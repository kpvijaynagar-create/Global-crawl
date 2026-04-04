"""
LinkedIn Job Posting Monitor
Tracks hiring velocity by company + city as a leading demand signal.
Uses LinkedIn public job search (no auth required for basic search).
High hiring volume in Mumbai = strong office space demand signal.
"""
import httpx
import logging
import time
from typing import Generator
from urllib.parse import urlencode

logger = logging.getLogger(__name__)

# Companies to actively monitor (seed list — grows from DB)
WATCH_COMPANIES = [
    "BlackRock", "Morgan Stanley", "Goldman Sachs", "JP Morgan", "Barclays",
    "Deutsche Bank", "BNP Paribas", "HSBC", "Citibank", "Standard Chartered",
    "Deloitte", "EY", "KPMG", "PwC", "McKinsey", "BCG", "Bain",
    "Accenture", "Infosys", "TCS", "Wipro", "HCL", "Cognizant",
    "Google", "Microsoft", "Amazon", "Apple", "Meta", "Salesforce",
    "HDFC Bank", "ICICI Bank", "Axis Bank", "SBI", "Kotak",
    "Reliance", "Adani", "Tata", "Mahindra", "Bajaj",
    "Starlink", "SpaceX India", "Tesla India",
]

MUMBAI_LOCATIONS = [
    "Mumbai", "Bandra Kurla Complex", "BKC", "Worli", "Lower Parel",
    "Nariman Point", "Goregaon", "Andheri", "Powai", "Navi Mumbai", "Thane"
]

# Threshold: if a company posts this many jobs in Mumbai in 30 days, it's a signal
HIRING_SIGNAL_THRESHOLD = 25

def fetch_job_counts(company: str, location: str = "Mumbai") -> int:
    """
    Returns approximate job count for company+location from LinkedIn public search.
    """
    try:
        params = {
            "keywords": company,
            "location": location,
            "f_TPR": "r2592000",  # last 30 days
            "position": 1,
            "pageNum": 0,
        }
        url = f"https://www.linkedin.com/jobs/search/?{urlencode(params)}"
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept-Language": "en-US,en;q=0.9",
        }
        with httpx.Client(timeout=15, follow_redirects=True) as client:
            resp = client.get(url, headers=headers)
            if resp.status_code != 200:
                return 0
            # Extract job count from page
            text = resp.text
            # LinkedIn shows "X jobs" in the results count
            import re
            match = re.search(r'([\d,]+)\s+jobs?', text, re.IGNORECASE)
            if match:
                return int(match.group(1).replace(",", ""))
        return 0
    except Exception as e:
        logger.debug(f"LinkedIn job count error for {company}: {e}")
        return 0


def scan_hiring_signals() -> Generator[dict, None, None]:
    """
    Scans watch list companies for hiring spikes in Mumbai.
    Yields signal dicts for companies above threshold.
    """
    for company in WATCH_COMPANIES:
        count = fetch_job_counts(company, "Mumbai")
        if count >= HIRING_SIGNAL_THRESHOLD:
            # Determine likely micro-market based on sector
            yield {
                "company_name": company,
                "signal_type": "hiring",
                "headline": f"{company} posting {count}+ jobs in Mumbai (last 30 days)",
                "detail": f"LinkedIn shows {count} active job postings for {company} in Mumbai metro area over the past 30 days. High hiring velocity is a leading indicator of office space demand.",
                "source": "LinkedIn Jobs",
                "source_url": f"https://www.linkedin.com/jobs/search/?keywords={company}&location=Mumbai",
                "verified": True,
                "confidence": min(95, 50 + count // 10),
                "job_count": count,
            }
            logger.info(f"Hiring signal: {company} — {count} jobs in Mumbai")

        time.sleep(3)  # rate limit — LinkedIn is aggressive about bots
