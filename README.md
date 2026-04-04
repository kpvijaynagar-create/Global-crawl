# NAT Global — Signal Intelligence Platform

Institutional-grade CRE demand intelligence. Detects office space demand before leases are signed.

## Architecture

```
[Crawler Service]  →  Supabase DB  ←→  [Next.js Platform]
  Python, Railway                        Vercel
```

## Quick Start

### 1. Supabase Setup
```sql
-- Run supabase/schema.sql in your Supabase SQL editor
```

### 2. Seed verified data
```bash
cd crawler
pip install -r requirements.txt
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... python -m db.seed
```

### 3. Next.js Platform
```bash
npm install
# Fill in .env.local with your Supabase keys
npm run dev
```

### 4. Crawler (Railway)
```bash
# Copy .env.crawler.example → .env.crawler, fill in keys
# Deploy to Railway:
railway up
# Or run locally:
docker-compose up
```

## Crawler Schedule
| Source | Frequency |
|--------|-----------|
| RSS (ET, BS, Mint, Reuters) | Every 15 min |
| LinkedIn Jobs | Every 2 hours |
| Naukri.com | Every 2 hours |
| MCA21 Filings | Every 6 hours |
| IGR Maharashtra | Every 4 hours |
| Rescore Engine | Every 30 min |

## Gemini Key Pool
Set `GEMINI_API_KEY_1` through `GEMINI_API_KEY_5` (or more).
The pool round-robins across keys with automatic backoff on 429s.

## Env Vars Needed
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY_1` ... `GEMINI_API_KEY_N` (crawler only)
