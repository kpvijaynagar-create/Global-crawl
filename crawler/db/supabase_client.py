"""
Supabase client for crawler — uses service role key for full write access.
"""
import os
import logging
from supabase import create_client, Client
from typing import Optional

logger = logging.getLogger(__name__)

_client: Optional[Client] = None

def get_client() -> Client:
    global _client
    if _client is None:
        url = os.environ["SUPABASE_URL"]
        key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
        _client = create_client(url, key)
    return _client


def upsert_company(slug: str, data: dict) -> dict:
    client = get_client()
    result = client.table("companies").upsert(
        {"slug": slug, **data},
        on_conflict="slug"
    ).execute()
    return result.data[0] if result.data else {}


def insert_signal(signal: dict) -> Optional[dict]:
    """
    Inserts a signal. Deduplicates by (company_slug, signal_date, headline).
    Returns inserted row or None if duplicate.
    """
    client = get_client()

    # Check for duplicate
    existing = client.table("signals").select("id").eq(
        "company_slug", signal["company_slug"]
    ).eq(
        "headline", signal["headline"][:200]
    ).execute()

    if existing.data:
        logger.debug(f"Duplicate signal skipped: {signal['headline'][:60]}")
        return None

    result = client.table("signals").insert(signal).execute()
    return result.data[0] if result.data else None


def get_company_by_name(name: str) -> Optional[dict]:
    """Fuzzy match company by name."""
    client = get_client()
    # Try exact match first
    result = client.table("companies").select("*").ilike("name", f"%{name}%").limit(1).execute()
    return result.data[0] if result.data else None


def update_company_score(slug: str, score: int, tier: str, sqft_min: int, sqft_max: int):
    client = get_client()
    client.table("companies").update({
        "demand_score": score,
        "demand_tier": tier,
        "est_sqft_min": sqft_min,
        "est_sqft_max": sqft_max,
        "last_updated": "now()",
    }).eq("slug", slug).execute()


def get_all_companies_with_signals() -> list[dict]:
    client = get_client()
    companies = client.table("companies").select("slug").execute().data
    result = []
    for co in companies:
        signals = client.table("signals").select("*").eq(
            "company_slug", co["slug"]
        ).execute().data
        result.append({"slug": co["slug"], "signals": signals})
    return result


def log_crawler_run(source: str, status: str, fetched: int, created: int, errors: str = ""):
    client = get_client()
    client.table("crawler_runs").insert({
        "source": source,
        "status": status,
        "articles_fetched": fetched,
        "signals_created": created,
        "errors": errors,
        "completed_at": "now()" if status != "running" else None,
    }).execute()


def refresh_market_stats():
    """Recomputes micro_market_stats from live company data."""
    client = get_client()
    companies = client.table("companies").select(
        "demand_tier, demand_score, target_markets, est_sqft_max"
    ).execute().data

    stats: dict[str, dict] = {}
    for co in companies:
        for market in (co.get("target_markets") or []):
            if market not in stats:
                stats[market] = {
                    "market": market,
                    "active_companies": 0,
                    "total_est_sqft": 0,
                    "score_sum": 0,
                    "critical_count": 0,
                    "high_count": 0,
                    "medium_count": 0,
                    "watch_count": 0,
                }
            s = stats[market]
            s["active_companies"] += 1
            s["total_est_sqft"] += co.get("est_sqft_max", 0) or 0
            s["score_sum"] += co.get("demand_score", 0) or 0
            tier = co.get("demand_tier", "WATCH")
            s[f"{tier.lower()}_count"] += 1

    for market, s in stats.items():
        avg = s["score_sum"] / s["active_companies"] if s["active_companies"] else 0
        client.table("micro_market_stats").upsert({
            "market": market,
            "active_companies": s["active_companies"],
            "total_est_sqft": s["total_est_sqft"],
            "avg_demand_score": round(avg, 2),
            "critical_count": s["critical_count"],
            "high_count": s["high_count"],
            "medium_count": s["medium_count"],
            "watch_count": s["watch_count"],
            "last_refreshed": "now()",
        }, on_conflict="market").execute()
