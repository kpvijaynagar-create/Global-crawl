"""
Production Scheduler — NAT Global Signal Crawler
Runs forever on Railway. HTTP health server starts FIRST.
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

# ── Start HTTP health server IMMEDIATELY (before any imports that might fail) ──
class HealthHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"NAT Crawler OK")
    def log_message(self, *args): pass

port = int(os.environ.get("PORT", 8080))
health_server = HTTPServer(("0.0.0.0", port), HealthHandler)
threading.Thread(target=health_server.serve_forever, daemon=True).start()
logger.info(f"Health server UP on port {port} — Railway will not kill this container")

# ── Now load crawler modules ──
from .pipeline import run_rss, run_linkedin, run_naukri, run_mca, run_igr, rescore_all

def safe_run(name: str, fn):
    try:
        logger.info(f"Starting: {name}")
        fn()
        logger.info(f"Done: {name}")
    except Exception as e:
        logger.error(f"{name} failed: {e}")

# ── Schedule ──
schedule.every(15).minutes.do(safe_run, "rss_feeds", run_rss)
schedule.every(2).hours.do(safe_run, "linkedin_jobs", run_linkedin)
schedule.every(2).hours.do(safe_run, "naukri_jobs", run_naukri)
schedule.every(6).hours.do(safe_run, "mca_filings", run_mca)
schedule.every(4).hours.do(safe_run, "igr_scraper", run_igr)
schedule.every(30).minutes.do(rescore_all)

# ── Run once on startup ──
safe_run("rss_feeds", run_rss)
rescore_all()

logger.info("Scheduler loop running — RSS every 15min")

while True:
    try:
        schedule.run_pending()
    except Exception as e:
        logger.error(f"Loop error: {e}")
    time.sleep(30)
