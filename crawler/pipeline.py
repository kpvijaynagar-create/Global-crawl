"""
Main Crawler Pipeline
Orchestrates: fetch → enrich → score → store → alert

Run modes:
  python -m crawler.pipeline --source all       # run all sources
  python -m crawler.pipeline --source rss       # RSS only
  python -m crawler.pipeline --source igr       # IGR only
  python -m crawler.pipeline --source linkedin  # LinkedIn only
  python -m crawler.pipeline --source mca       # MCA only
  python -m crawler.pipeline --rescore          # rescore all companies without crawling
"""
import argparse
import logging
import os
import sys
import time
from datetime import datetime

from .sources.rss_feeds import fetch_articles
from .sources.linkedin_jobs import scan_hiring_signals
from .sources.naukri_scraper import scan_naukri_signals
from .sources.mca_scraper import fetch_new_incorporations
from .sources.igr_scraper import scrape_igr_leases
from .llm.groq_enricher import enrich_article
from .scoring.engine import score_company, estimate_sqft
from .db.supabase_client import (
    get_company_by_name, upsert_company, insert_signal,
    get_all_companies_with_signals, update_company_score,
    log_crawler_run, refresh_market_stats
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[
        logging.StreamHandler(sys.stdout),
        logging.FileHandler("crawler.log", encoding="utf-8"),
    ]
)
logger = logging.getLogger(__name__)


def slugify(name: str) -> str:
    import re
    return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')


def process_raw_signal(raw: dict, source_name: str) -> int:
    """
    Takes a raw signal dict (from any source), enriches if needed,
    resolves company, inserts signal. Returns 1 if inserted, 0 if skipped.
    """
    company_name = raw.get("company_name")
    signal_type = raw.get("signal_type")

    # If it came from RSS, needs Gemini enrichment
    if "full_text" in raw:
        enriched = enrich_article(raw["full_text"], source_name)
        if not enriched:
            return 0
        company_name = enriched.get("company_name")
        signal_type = enriched.get("signal_type")
        raw.update(enriched)

    if not company_name:
        return 0

    slug = slugify(company_name)

    # Upsert company (create if not exists)
    existing = get_company_by_name(company_name)
    if not existing:
        upsert_company(slug, {
            "name": company_name,
            "sector": "Unknown",
            "demand_score": 0,
            "demand_tier": "WATCH",
            "target_markets": raw.get("micro_markets", []),
            "est_sqft_min": raw.get("estimated_sqft_min", 0) or 0,
            "est_sqft_max": raw.get("estimated_sqft_max", 0) or 0,
        })
    else:
        slug = existing["slug"]

    # Build signal record
    signal_record = {
        "company_slug": slug,
        "signal_date": raw.get("published", datetime.now().isoformat())[:10],
        "signal_type": signal_type or "news_mention",
        "headline": (raw.get("headline") or raw.get("title", ""))[:500],
        "detail": raw.get("detail") or raw.get("summary", ""),
        "source": raw.get("source") or raw.get("source_name", source_name),
        "source_url": raw.get("url") or raw.get("source_url", ""),
        "verified": raw.get("verified", False),
        "inferred_note": raw.get("inferred_note", ""),
        "confidence": raw.get("confidence", 50),
        "raw_text": (raw.get("full_text") or "")[:2000],
        "job_count": raw.get("job_count", 0),
    }

    inserted = insert_signal(signal_record)
    return 1 if inserted else 0


def run_rss(limit: int = 20) -> tuple[int, int]:
    fetched, created = 0, 0
    for article in fetch_articles():
        fetched += 1
        created += process_raw_signal(article, article["source"])
        if fetched >= limit:
            break
        time.sleep(0.2)
    return fetched, created


def run_linkedin() -> tuple[int, int]:
    fetched, created = 0, 0
    for signal in scan_hiring_signals():
        fetched += 1
        created += process_raw_signal(signal, "LinkedIn Jobs")
    return fetched, created


def run_naukri() -> tuple[int, int]:
    fetched, created = 0, 0
    for signal in scan_naukri_signals():
        fetched += 1
        created += process_raw_signal(signal, "Naukri.com")
    return fetched, created


def run_mca() -> tuple[int, int]:
    fetched, created = 0, 0
    for signal in fetch_new_incorporations(days_back=7):
        fetched += 1
        created += process_raw_signal(signal, "MCA21")
    return fetched, created


def run_igr() -> tuple[int, int]:
    fetched, created = 0, 0
    for signal in scrape_igr_leases(days_back=3):
        fetched += 1
        created += process_raw_signal(signal, "IGR Maharashtra")
    return fetched, created


def rescore_all():
    """Recompute demand scores for all companies based on current signals."""
    logger.info("Rescoring all companies...")
    companies = get_all_companies_with_signals()
    for co in companies:
        score, tier = score_company(co["signals"])
        sqft_min, sqft_max = estimate_sqft(co["signals"])
        update_company_score(co["slug"], score, tier, sqft_min, sqft_max)
    refresh_market_stats()
    logger.info(f"Rescored {len(companies)} companies")


def main():
    parser = argparse.ArgumentParser(description="NAT Signal Crawler")
    parser.add_argument("--source", default="all", choices=["all", "rss", "igr", "linkedin", "naukri", "mca"])
    parser.add_argument("--rescore", action="store_true", help="Only rescore, no crawling")
    args = parser.parse_args()

    if args.rescore:
        rescore_all()
        return

    runners = {
        "rss": ("rss_feeds", run_rss),
        "linkedin": ("linkedin_jobs", run_linkedin),
        "naukri": ("naukri_jobs", run_naukri),
        "mca": ("mca_filings", run_mca),
        "igr": ("igr_scraper", run_igr),
    }

    sources_to_run = list(runners.keys()) if args.source == "all" else [args.source]

    total_fetched, total_created = 0, 0
    for src in sources_to_run:
        source_name, runner = runners[src]
        logger.info(f"Starting source: {source_name}")
        log_crawler_run(source_name, "running", 0, 0)
        try:
            f, c = runner()
            total_fetched += f
            total_created += c
            log_crawler_run(source_name, "completed", f, c)
            logger.info(f"{source_name}: fetched={f}, signals_created={c}")
        except Exception as e:
            log_crawler_run(source_name, "failed", 0, 0, str(e))
            logger.error(f"{source_name} failed: {e}")

    # Always rescore after crawl
    rescore_all()
    logger.info(f"Pipeline complete. Total fetched={total_fetched}, created={total_created}")


if __name__ == "__main__":
    main()
