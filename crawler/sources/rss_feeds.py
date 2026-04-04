"""
RSS Feed Crawler — ingests articles from ET, Business Standard, Mint, Reuters India
"""
import feedparser
import httpx
import logging
from datetime import datetime, timezone
from typing import Generator

logger = logging.getLogger(__name__)

# All major Indian business/CRE news RSS feeds
RSS_SOURCES = [
    {
        "name": "Economic Times",
        "url": "https://economictimes.indiatimes.com/industry/services/property-/-cstruction/rssfeeds/13358259.cms",
        "category": "cre"
    },
    {
        "name": "Economic Times",
        "url": "https://economictimes.indiatimes.com/markets/stocks/rssfeeds/2146842.cms",
        "category": "markets"
    },
    {
        "name": "Business Standard",
        "url": "https://www.business-standard.com/rss/companies-101.rss",
        "category": "companies"
    },
    {
        "name": "Business Standard",
        "url": "https://www.business-standard.com/rss/economy-policy-102.rss",
        "category": "economy"
    },
    {
        "name": "Mint",
        "url": "https://www.livemint.com/rss/companies",
        "category": "companies"
    },
    {
        "name": "Mint",
        "url": "https://www.livemint.com/rss/industry",
        "category": "industry"
    },
    {
        "name": "Reuters India",
        "url": "https://feeds.reuters.com/reuters/INbusinessNews",
        "category": "business"
    },
    {
        "name": "Financial Express",
        "url": "https://www.financialexpress.com/feed/",
        "category": "general"
    },
    {
        "name": "NDTV Profit",
        "url": "https://feeds.feedburner.com/ndtvprofit-latest",
        "category": "general"
    },
    {
        "name": "Moneycontrol",
        "url": "https://www.moneycontrol.com/rss/business.xml",
        "category": "business"
    },
]

# Keywords that indicate CRE relevance — pre-filter before sending to Gemini
CRE_KEYWORDS = [
    "office", "lease", "sqft", "sq ft", "square feet", "workspace",
    "headquarters", "hq", "campus", "expand", "expansion", "hiring",
    "employees", "workforce", "relocat", "consolidat", "bkc", "worli",
    "lower parel", "nariman point", "goregaon", "andheri", "powai",
    "navi mumbai", "thane", "mumbai office", "joint venture", "jv",
    "merger", "acquisition", "funding", "series", "ipo", "listed",
    "gcc", "global capability centre", "captive", "mca", "igr",
    "registration", "incorporate", "sebi", "rbi license"
]

def is_cre_relevant(text: str) -> bool:
    text_lower = text.lower()
    return any(kw in text_lower for kw in CRE_KEYWORDS)

def fetch_articles() -> Generator[dict, None, None]:
    """
    Yields article dicts: {title, summary, url, published, source}
    Pre-filtered for CRE relevance.
    """
    seen_urls: set[str] = set()

    for feed_config in RSS_SOURCES:
        try:
            logger.info(f"Fetching RSS: {feed_config['name']} ({feed_config['category']})")
            feed = feedparser.parse(feed_config["url"])

            for entry in feed.entries:
                url = entry.get("link", "")
                if url in seen_urls:
                    continue
                seen_urls.add(url)

                title = entry.get("title", "")
                summary = entry.get("summary", "") or entry.get("description", "")
                combined = f"{title} {summary}"

                if not is_cre_relevant(combined):
                    continue

                published = entry.get("published_parsed")
                pub_dt = datetime(*published[:6], tzinfo=timezone.utc) if published else datetime.now(timezone.utc)

                yield {
                    "title": title,
                    "summary": summary,
                    "url": url,
                    "published": pub_dt.isoformat(),
                    "source": feed_config["name"],
                    "full_text": combined,
                }

        except Exception as e:
            logger.error(f"RSS fetch error for {feed_config['name']}: {e}")
            continue
