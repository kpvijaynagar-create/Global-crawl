"""
NLP Enrichment using Groq (Llama 3.1 70B)
Free tier: 14,400 requests/day, 30 RPM — plenty for our crawler.
"""
import json
import logging
import os
import re
import time
from typing import Optional
from groq import Groq

logger = logging.getLogger(__name__)

_client: Optional[Groq] = None

def get_client() -> Groq:
    global _client
    if _client is None:
        _client = Groq(api_key=os.environ["GROQ_API_KEY"])
    return _client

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

Return ONLY valid JSON, no markdown, no explanation:
{
  "is_cre_relevant": true or false,
  "company_name": "exact company name or null",
  "signal_type": "one of the types above or null",
  "headline": "concise 1-line signal headline max 120 chars",
  "detail": "2-3 sentence detail of what the signal means for space demand",
  "micro_markets": ["list from: BKC, Worli, Lower Parel, Nariman Point, Goregaon, Andheri, Powai, Navi Mumbai, Thane, Global"],
  "estimated_sqft_min": integer or null,
  "estimated_sqft_max": integer or null,
  "confidence": integer 0-100,
  "verified": true,
  "source_name": "publication name"
}

If not CRE relevant return: {"is_cre_relevant": false}

Article:
"""

def enrich_article(article_text: str, source_name: str = "") -> Optional[dict]:
    if len(article_text.strip()) < 100:
        return None

    try:
        client = get_client()
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "user", "content": EXTRACTION_PROMPT + article_text[:3000]}
            ],
            temperature=0.1,
            max_tokens=512,
        )
        raw = response.choices[0].message.content or ""
        raw = re.sub(r"```json|```", "", raw).strip()

        data = json.loads(raw)
        if not data.get("is_cre_relevant"):
            return None
        if not data.get("company_name") or not data.get("signal_type"):
            return None

        data["source_name"] = source_name or data.get("source_name", "Unknown")
        return data

    except json.JSONDecodeError as e:
        logger.warning(f"JSON parse error: {e}")
        return None
    except Exception as e:
        err = str(e)
        if "rate" in err.lower() or "429" in err:
            logger.warning(f"Groq rate limit hit, sleeping 10s")
            time.sleep(10)
        else:
            logger.error(f"Groq enrichment error: {e}")
        return None
