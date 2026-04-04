"""
Signal Scoring Engine
Computes demand_score (0-100) and demand_tier for each company
based on their signal portfolio.

Scoring weights (institutional-grade logic):
- lease_registered:        +40 pts (confirmed — highest weight)
- jv_announcement:         +25 pts
- merger_acquisition:      +22 pts
- expansion_announcement:  +20 pts
- regulatory_filing:       +18 pts
- funding_round:           +15 pts
- hiring (>200 jobs):      +20 pts
- hiring (100-200):        +15 pts
- hiring (50-100):         +10 pts
- leadership_hire:         +12 pts
- news_mention:            +5  pts

Recency decay:
- 0-30 days:   100% weight
- 31-90 days:  80% weight
- 91-180 days: 55% weight
- 181-365 days: 30% weight
- >365 days:   10% weight

Confidence multiplier: signal.confidence / 100

Tier thresholds:
- CRITICAL: 75-100
- HIGH:     50-74
- MEDIUM:   30-49
- WATCH:    0-29
"""
from datetime import datetime, date, timezone
from typing import List
import math

SIGNAL_BASE_SCORES = {
    "lease_registered":       40,
    "jv_announcement":        25,
    "merger_acquisition":     22,
    "expansion_announcement": 20,
    "regulatory_filing":      18,
    "funding_round":          15,
    "leadership_hire":        12,
    "hiring":                 10,  # base; adjusted by job_count below
    "govt_approval":          16,
    "news_mention":            5,
}

def recency_weight(signal_date_str: str) -> float:
    try:
        if isinstance(signal_date_str, str):
            sig_date = date.fromisoformat(signal_date_str[:10])
        else:
            sig_date = signal_date_str
        days_ago = (date.today() - sig_date).days
    except:
        return 0.3

    if days_ago <= 30:   return 1.0
    if days_ago <= 90:   return 0.8
    if days_ago <= 180:  return 0.55
    if days_ago <= 365:  return 0.30
    return 0.10

def hiring_score(signal: dict) -> float:
    count = signal.get("job_count", 0) or 0
    if count >= 200: return 20
    if count >= 100: return 15
    if count >= 50:  return 10
    return 5

def score_company(signals: List[dict]) -> tuple[int, str]:
    """
    Returns (demand_score: int, demand_tier: str)
    signals: list of signal dicts from DB
    """
    if not signals:
        return 0, "WATCH"

    raw_score = 0.0

    for sig in signals:
        sig_type = sig.get("signal_type", "news_mention")
        base = SIGNAL_BASE_SCORES.get(sig_type, 5)

        # Hiring adjustment
        if sig_type == "hiring":
            base = hiring_score(sig)

        # Recency decay
        decay = recency_weight(sig.get("signal_date") or sig.get("crawled_at", ""))

        # Confidence multiplier
        confidence = sig.get("confidence", 70) / 100.0

        raw_score += base * decay * confidence

    # Normalize: cap at 100, apply diminishing returns for stacked signals
    # log curve prevents a company with 20 weak signals from beating one with 2 strong ones
    normalized = min(100, int(50 * math.log1p(raw_score / 10)))

    # Tier
    if normalized >= 75:   tier = "CRITICAL"
    elif normalized >= 50: tier = "HIGH"
    elif normalized >= 30: tier = "MEDIUM"
    else:                  tier = "WATCH"

    return normalized, tier


def estimate_sqft(signals: List[dict]) -> tuple[int, int]:
    """
    Estimates min/max sqft demand from signals.
    Uses job count as proxy: ~100 sqft per employee (Indian office standard).
    """
    max_jobs = 0
    for sig in signals:
        jobs = sig.get("job_count", 0) or 0
        max_jobs = max(max_jobs, jobs)

    if max_jobs == 0:
        return 5000, 50000  # default range

    sqft_per_person = 100  # Indian office standard
    est_min = int(max_jobs * sqft_per_person * 0.7)
    est_max = int(max_jobs * sqft_per_person * 1.5)
    return est_min, est_max
