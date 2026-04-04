"""
Maharashtra IGR (Inspector General of Registration) Scraper
Scrapes registered lease deeds from IGR Maharashtra public portal.
This is the ground truth for confirmed office leases.
Uses Playwright for JS-rendered pages.
"""
import logging
import time
import os
from datetime import datetime, timedelta
from typing import Generator

logger = logging.getLogger(__name__)

IGR_BASE = "https://igrmaharashtra.gov.in"
IGR_SEARCH_URL = f"{IGR_BASE}/eSearch/eSearchMain.aspx"

# Mumbai district codes in IGR
MUMBAI_DISTRICTS = {
    "Mumbai City": "31",
    "Mumbai Suburban": "32",
    "Thane": "33",
}

# Article types for commercial leases
COMMERCIAL_ARTICLE_TYPES = [
    "Agreement for Leave and License",
    "Lease Deed",
    "Leave and License Agreement",
]

def scrape_igr_leases(days_back: int = 3) -> Generator[dict, None, None]:
    """
    Scrapes IGR Maharashtra for recently registered commercial leases.
    Requires Playwright — install with: playwright install chromium
    """
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        logger.error("Playwright not installed. Run: pip install playwright && playwright install chromium")
        return

    since = datetime.now() - timedelta(days=days_back)

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=["--no-sandbox", "--disable-dev-shm-usage"]
        )
        context = browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        )
        page = context.new_page()

        for district_name, district_code in MUMBAI_DISTRICTS.items():
            try:
                logger.info(f"Scraping IGR: {district_name}")
                page.goto(IGR_SEARCH_URL, timeout=30000)
                page.wait_for_load_state("networkidle")

                # Select district
                page.select_option("#ddlDistrict", value=district_code)
                page.wait_for_timeout(1000)

                # Select article type — Leave and License
                page.select_option("#ddlArticle", label="Agreement for Leave and License")
                page.wait_for_timeout(500)

                # Set date range
                from_date = since.strftime("%d/%m/%Y")
                to_date = datetime.now().strftime("%d/%m/%Y")
                page.fill("#txtFromDate", from_date)
                page.fill("#txtToDate", to_date)

                # Submit
                page.click("#btnSearch")
                page.wait_for_load_state("networkidle", timeout=15000)

                # Parse results table
                rows = page.query_selector_all("table#GridView1 tr")
                for row in rows[1:]:  # skip header
                    cells = row.query_selector_all("td")
                    if len(cells) < 6:
                        continue

                    doc_no = cells[0].inner_text().strip()
                    reg_date = cells[1].inner_text().strip()
                    party1 = cells[2].inner_text().strip()  # licensor
                    party2 = cells[3].inner_text().strip()  # licensee (company)
                    area = cells[4].inner_text().strip()
                    consideration = cells[5].inner_text().strip()

                    # Skip residential (small areas)
                    try:
                        area_num = float(area.replace(",", "").replace("sqft", "").strip())
                        if area_num < 500:  # below 500 sqft = likely residential
                            continue
                    except:
                        pass

                    yield {
                        "source": "IGR Maharashtra",
                        "source_url": f"{IGR_BASE}/eSearch/DocumentDetails.aspx?docno={doc_no}",
                        "igr_doc_number": doc_no,
                        "registration_date": reg_date,
                        "licensor": party1,
                        "licensee": party2,
                        "area_sqft": area,
                        "consideration": consideration,
                        "district": district_name,
                        "signal_type": "lease_registered",
                        "headline": f"{party2} registers {area} sqft lease in {district_name}",
                        "detail": f"IGR Doc #{doc_no} registered {reg_date}. Licensor: {party1}. Area: {area} sqft. Consideration: {consideration}.",
                        "verified": True,
                    }

                time.sleep(2)  # polite between districts

            except Exception as e:
                logger.error(f"IGR scrape error for {district_name}: {e}")
                continue

        browser.close()


def scrape_igr_with_proxy(proxy_url: str, days_back: int = 3) -> Generator[dict, None, None]:
    """
    Same as above but routes through a proxy (Bright Data / Oxylabs).
    Use when IGR blocks direct scraping.
    """
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        logger.error("Playwright not installed.")
        return

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            proxy={"server": proxy_url},
            args=["--no-sandbox"]
        )
        # rest is identical to scrape_igr_leases
        # TODO: refactor into shared _scrape_igr(page, district, ...) helper
        browser.close()
