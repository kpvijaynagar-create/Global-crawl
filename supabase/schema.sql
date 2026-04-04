-- ═══════════════════════════════════════════════════════════════
-- NAT GLOBAL — Signal Intelligence Platform
-- Supabase Schema v1.0
-- ═══════════════════════════════════════════════════════════════

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ─── COMPANIES ───────────────────────────────────────────────────
create table if not exists companies (
  id              uuid primary key default uuid_generate_v4(),
  slug            text unique not null,
  name            text not null,
  sector          text not null,
  hq              text,
  description     text,
  demand_score    integer default 0 check (demand_score between 0 and 100),
  demand_tier     text check (demand_tier in ('CRITICAL','HIGH','MEDIUM','WATCH')) default 'WATCH',
  target_markets  text[] default '{}',
  est_sqft_min    integer default 0,
  est_sqft_max    integer default 0,
  last_updated    timestamptz default now(),
  created_at      timestamptz default now()
);

-- ─── SIGNALS ─────────────────────────────────────────────────────
create table if not exists signals (
  id              uuid primary key default uuid_generate_v4(),
  company_id      uuid references companies(id) on delete cascade,
  company_slug    text not null,
  signal_date     date not null,
  signal_type     text not null check (signal_type in (
                    'hiring','jv_announcement','regulatory_filing',
                    'merger_acquisition','expansion_announcement',
                    'leadership_hire','funding_round','lease_registered',
                    'govt_approval','news_mention'
                  )),
  headline        text not null,
  detail          text,
  source          text not null,   -- named source: ET, Bloomberg, IGR, MCA
  source_url      text,
  verified        boolean default false,
  inferred_note   text,            -- shown when verified=false
  confidence      integer default 50 check (confidence between 0 and 100),
  raw_text        text,            -- original crawled text
  crawled_at      timestamptz default now(),
  created_at      timestamptz default now()
);

-- ─── LEASE RECORDS ───────────────────────────────────────────────
create table if not exists lease_records (
  id              uuid primary key default uuid_generate_v4(),
  company_id      uuid references companies(id) on delete cascade,
  company_slug    text not null,
  lease_date      date not null,
  area_sqft       integer not null,
  rent_per_sqft   numeric(10,2),
  micro_market    text not null,
  building        text,
  igr_doc_number  text,
  source          text not null,
  created_at      timestamptz default now()
);

-- ─── MICRO MARKET STATS (materialized, refreshed by crawler) ─────
create table if not exists micro_market_stats (
  id                  uuid primary key default uuid_generate_v4(),
  market              text unique not null,
  active_companies    integer default 0,
  total_est_sqft      bigint default 0,
  avg_demand_score    numeric(5,2) default 0,
  critical_count      integer default 0,
  high_count          integer default 0,
  medium_count        integer default 0,
  watch_count         integer default 0,
  last_refreshed      timestamptz default now()
);

-- ─── WATCHLISTS ──────────────────────────────────────────────────
create table if not exists watchlists (
  id              uuid primary key default uuid_generate_v4(),
  user_id         uuid not null,   -- Supabase auth.users.id
  company_slug    text not null,
  notes           text,
  alert_enabled   boolean default true,
  added_at        timestamptz default now(),
  unique(user_id, company_slug)
);

-- ─── ALERTS ──────────────────────────────────────────────────────
create table if not exists alerts (
  id              uuid primary key default uuid_generate_v4(),
  user_id         uuid not null,
  company_slug    text not null,
  signal_id       uuid references signals(id) on delete cascade,
  alert_type      text check (alert_type in ('score_change','new_signal','tier_upgrade','lease_confirmed')),
  message         text not null,
  read            boolean default false,
  sent_email      boolean default false,
  sent_whatsapp   boolean default false,
  created_at      timestamptz default now()
);

-- ─── CRAWLER RUNS (audit log) ────────────────────────────────────
create table if not exists crawler_runs (
  id              uuid primary key default uuid_generate_v4(),
  source          text not null,   -- 'et_rss', 'mca_filings', 'igr_scraper', etc.
  status          text check (status in ('running','completed','failed')),
  articles_fetched integer default 0,
  signals_created  integer default 0,
  errors          text,
  started_at      timestamptz default now(),
  completed_at    timestamptz
);

-- ─── INDEXES ─────────────────────────────────────────────────────
create index if not exists idx_signals_company_slug on signals(company_slug);
create index if not exists idx_signals_date on signals(signal_date desc);
create index if not exists idx_signals_type on signals(signal_type);
create index if not exists idx_signals_crawled on signals(crawled_at desc);
create index if not exists idx_companies_tier on companies(demand_tier);
create index if not exists idx_companies_score on companies(demand_score desc);
create index if not exists idx_watchlists_user on watchlists(user_id);
create index if not exists idx_alerts_user on alerts(user_id, read);

-- ─── ROW LEVEL SECURITY ──────────────────────────────────────────
alter table companies enable row level security;
alter table signals enable row level security;
alter table lease_records enable row level security;
alter table micro_market_stats enable row level security;
alter table watchlists enable row level security;
alter table alerts enable row level security;
alter table crawler_runs enable row level security;

-- Public read for companies, signals, leases, market stats
create policy "public_read_companies" on companies for select using (true);
create policy "public_read_signals" on signals for select using (true);
create policy "public_read_leases" on lease_records for select using (true);
create policy "public_read_market_stats" on micro_market_stats for select using (true);

-- Service role can write everything (crawler uses service role key)
create policy "service_write_companies" on companies for all using (auth.role() = 'service_role');
create policy "service_write_signals" on signals for all using (auth.role() = 'service_role');
create policy "service_write_leases" on lease_records for all using (auth.role() = 'service_role');
create policy "service_write_market_stats" on micro_market_stats for all using (auth.role() = 'service_role');
create policy "service_write_crawler_runs" on crawler_runs for all using (auth.role() = 'service_role');

-- Watchlists: users own their own rows
create policy "user_watchlist" on watchlists for all using (auth.uid() = user_id);

-- Alerts: users see their own
create policy "user_alerts" on alerts for select using (auth.uid() = user_id);
create policy "service_write_alerts" on alerts for all using (auth.role() = 'service_role');
