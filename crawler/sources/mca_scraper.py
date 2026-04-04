"""
MCA21 Filing Scraper
Monitors Ministry of Corporate Affairs for new company incorporations,
charge registrations, and director appointments in Mumbai.
Uses MCA's public search API endpoints.
"""
import httpx
import logging
import time
from datetime import datetime, timedelta
from typing import Generator

logger = logging.getLogger(__name__)

MCA_BASE = "https://www.mca.gov.in/mcafoportal"

# Mumbai ROC codes
MUMBAI_ROC = ["ROC-MUMBAI", "ROC-MUM"]

# Company types that signal office demand
TARGET_COMPANY_TYPES = [
    "Private Limited", "Public Limited", "LLP",
    "Foreign Company", "Section 8"
]

# Sectors that strongly correlate with office demand
HIGH_SIGNAL_SECTORS = [
    "Financial Services", "Banking", "Insurance", "Technology",
    "Consulting", "Legal", "Media", "Pharmaceutical", "Real Estate",
    "E-Commerce", "Fintech", "NBFC"
]

def fetch_new_incorporations(days_back: int = 7) -> Generator[dict, None, None]:
    """
    Fetches recently incorporated companies in Mumbai ROC.
    MCA public data — no auth required for basic search.
    """
    since = (datetime.now() - timedelta(days=days_back)).strftime("%d/%m/%Y")

    try:
        # MCA company search endpoint
        url = f"{MCA_BASE}/viewDataService"
        params = {
            "query": "companySearch",
            "roc": "ROC-MUMBAI",
            "dateOfIncorporation": since,
            "companyStatus": "Active"
        }

        headers = {
            "User-Agent": "Mozilla/5.0 (compatible; NAT-Signal-Bot/1.0)",
            "Accept": "application/json",
        }

        with httpx.Client(timeout=30, follow_redirects=True) as client:
            resp = client.get(url, params=params, headers=headers)
            if resp.status_code != 200:
                logger.warning(f"MCA returned {resp.status_code}")
                return

            data = resp.json()
            companies = data.get("companyDetails", [])

            for co in companies:
                name = co.get("companyName", "")
                cin = co.get("cin", "")
                inc_date = co.get("dateOfIncorporation", "")
                category = co.get("companyCategory", "")
                paid_up = co.get("paidUpCapital", 0)

                # Filter: high paid-up capital = serious player
                if paid_up and int(str(paid_up).replace(",", "") or 0) < 1_000_000:
                    continue

                yield {
                    "company_name": name,
                    "cin": cin,
                    "incorporation_date": inc_date,
                    "category": category,
                    "paid_up_capital": paid_up,
                    "source": "MCA21",
                    "source_url": f"https://www.mca.gov.in/mcafoportal/companyLLPMasterData.do?cin={cin}",
                    "signal_type": "regulatory_filing",
                    "headline": f"{name} incorporated in Mumbai ROC ({inc_date})",
                    "detail": f"New {category} company registered with MCA in Mumbai jurisdiction. CIN: {cin}. Paid-up capital: ₹{paid_up}.",
                }
                time.sleep(0.5)  # polite crawl

    except Exception as e:
        logger.error(f"MCA scraper error: {e}")


def fetch_charge_registrations() -> Generator[dict, None, None]:
    """
    Charge registrations often indicate large capex / office buildout financing.
    """
    # Placeholder — MCA charge search requires form submission
    # Will be implemented with Playwright for JS-rendered pages
    logger.info("MCA charge registration scraper: requires Playwright (see igr_scraper.py pattern)")
    return
    yield  # make it a generator
