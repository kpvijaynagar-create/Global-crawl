"""
Production Scheduler — runs on Railway/VPS
Cron schedule:
  - RSS feeds:    every 15 minutes
  - LinkedIn:     every 2 hours
  - Naukri:       every 2 hours
  - MCA:          every 6 hours
  - IGR:          every 4 hours
  - Rescore:      every 30 minutes
"""
import schedule
import time
import logging
import sys
import threading
import os
from http.server import HTTPServer, BaseHTTPRequestHandler
from dotenv import load_dotenv

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger(__name__)

from .pipeline import run_rss, run_linkedin, run_naukri, run_mca, run_igr, rescore_all
from .db.supabase_client import log_crawler_run

def safe_run(name: str, fn):
    try:
        logger.info(f"Scheduled run: {name}")
        result = fn()
        logger.info(f"{name} complete: {result}")
    except Exception as e:
        logger.error(f"{name} failed: {e}")

schedule.every(15).minutes.do(safe_run, "rss_feeds", run_rss)
schedule.every(2).hours.do(safe_run, "linkedin_jobs", run_linkedin)
schedule.every(2).hours.do(safe_run, "naukri_jobs", run_naukri)
schedule.every(6).hours.do(safe_run, "mca_filings", run_mca)
schedule.every(4).hours.do(safe_run, "igr_scraper", run_igr)
schedule.every(30).minutes.do(rescore_all)

logger.info("NAT Signal Crawler scheduler started")
logger.info("RSS: every 15min | LinkedIn/Naukri: every 2h | MCA: every 6h | IGR: every 4h")

# Run all immediately on startup
try:
    safe_run("rss_feeds", run_rss)
    rescore_all()
except Exception as e:
    logger.error(f"Startup run failed: {e}")

logger.info("Entering scheduler loop — running forever")

# Railway requires an open port — run a minimal health server in background
class HealthHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"NAT Crawler running")
    def log_message(self, *args): pass  # silence access logs

port = int(os.environ.get("PORT", 8080))
server = HTTPServer(("0.0.0.0", port), HealthHandler)
threading.Thread(target=server.serve_forever, daemon=True).start()
logger.info(f"Health server listening on port {port}")

while True:
    try:
        schedule.run_pending()
    except Exception as e:
        logger.error(f"Scheduler loop error: {e}")
    time.sleep(30)
