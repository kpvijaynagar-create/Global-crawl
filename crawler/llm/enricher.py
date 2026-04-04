"""
NLP Enrichment — extracts structured signal data from raw article text
using Gemini. Returns a structured dict or None if not CRE-relevant.
"""
import json
import logging
import re
from typing import Optional
from .gemini_pool import get_pool

logger = logging.getLogger(__name__)

EXTRACTION_PROMPT = """You are a Commercial Real Estate (CRE) signal intelligence analyst for India.

Analyze the following news article and extract structured data IF it contains signals of office space demand.

Signals to detect:
- hiring: company hiring 50+ people in a city
- jv_announcement: joint venture or partnership that implies office setup
- regulatory_filing: MCA incorporation, SEBI registration, RBI license, DoT spectrum
- merger_acquisition: M&A that implies space consolidation or expansion
- expansion_announcement: company explicitly announcing expansion to a city
- leadership_hire: senior hire (C-suite, VP+) implying new office
- funding_round: funding that will be used for expansion/hiring
- lease_registered: office lease registered at IGR or mentioned in news
- govt_approval: SEZ, DPIIT, government approval implying office setup
- news_mention: general mention of office space plans

Return ONLY valid JSON in this exact format (no markdown, no explanation):
{{
  "is_cre_relevant": true/false,
  "company_name": "exact company name or null",
  "signal_type": "one of the types above or null",
  "headline": "concise 1-line signal headline (max 120 chars)",
  "detail": "2-3 sentence detail of what the signal means for space demand",
  "micro_markets": ["BKC", "Worli", "Lower Parel", "Nariman Point", "Goregaon", "Andheri", "Powai", "Navi Mumbai", "Thane", "Global"],
  "estimated_sqft_min": integer or null,
  "estimated_sqft_max": integer or null,
  "confidence": integer 0-100,
  "verified": true,
  "source_name": "publication name e.g. Economic Times, Bloomberg, Business Standard"
}}

If not CRE relevant, return: {{"is_cre_relevant": false}}

Article:
{article_text}
"""

def enrich_article(article_text: str, source_name: str = "") -> Optional[dict]:
    """
    Takes raw article text, returns enriched signal dict or None.
    """
    if len(article_text.strip()) < 100:
        return None

    prompt = EXTRACTION_PROMPT.format(article_text=article_text[:4000])  # cap tokens

    try:
        pool = get_pool()
        raw = pool.generate(prompt)
        if not raw:
            return None

        # Strip markdown code fences if present
        raw = re.sub(r"```json|```", "", raw).strip()

        data = json.loads(raw)
        if not data.get("is_cre_relevant"):
            return None

        # Validate required fields
        if not data.get("company_name") or not data.get("signal_type"):
            return None

        data["source_name"] = source_name or data.get("source_name", "Unknown")
        return data

    except json.JSONDecodeError as e:
        logger.warning(f"JSON parse error in enrichment: {e}")
        return None
    except Exception as e:
        logger.error(f"Enrichment error: {e}")
        return None
