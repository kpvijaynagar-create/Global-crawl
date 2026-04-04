// ─── Signal Engine Core Types ───────────────────────────────────────────────

export type SignalType =
  | 'hiring'
  | 'jv_announcement'
  | 'regulatory_filing'
  | 'merger_acquisition'
  | 'expansion_announcement'
  | 'leadership_hire'
  | 'funding_round'
  | 'lease_registered'
  | 'govt_approval'
  | 'news_mention'

export type DemandTier = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'WATCH'

export type MicroMarket =
  | 'BKC'
  | 'Worli'
  | 'Lower Parel'
  | 'Nariman Point'
  | 'Goregaon'
  | 'Andheri'
  | 'Powai'
  | 'Navi Mumbai'
  | 'Thane'
  | 'Global'

export interface Signal {
  id: string
  company_id?: string
  company_slug: string
  signal_date: string
  signal_type: SignalType
  headline: string
  detail?: string
  source: string
  source_url?: string
  verified: boolean
  inferred_note?: string
  confidence: number
  job_count?: number
  crawled_at?: string
  created_at?: string
}

export interface LeaseRecord {
  id: string
  company_slug: string
  lease_date: string
  area_sqft: number
  rent_per_sqft: number
  micro_market: MicroMarket
  building?: string
  igr_doc_number?: string
  source: string
}

export interface Company {
  id: string
  slug: string
  name: string
  sector: string
  hq?: string
  description?: string
  demand_score: number
  demand_tier: DemandTier
  target_markets: MicroMarket[]
  est_sqft_min: number
  est_sqft_max: number
  last_updated: string
  created_at: string
  signals?: Signal[]
  lease_records?: LeaseRecord[]
}

export interface MicroMarketStat {
  market: MicroMarket
  active_companies: number
  total_est_sqft: number
  avg_demand_score: number
  critical_count: number
  high_count: number
  medium_count: number
  watch_count: number
  last_refreshed: string
}

export interface CrawlerRun {
  id: string
  source: string
  status: 'running' | 'completed' | 'failed'
  articles_fetched: number
  signals_created: number
  errors?: string
  started_at: string
  completed_at?: string
}

export const SIGNAL_TYPE_LABELS: Record<SignalType, string> = {
  hiring: 'Hiring Surge',
  jv_announcement: 'JV Announcement',
  regulatory_filing: 'Regulatory Filing',
  merger_acquisition: 'M&A',
  expansion_announcement: 'Expansion',
  leadership_hire: 'Leadership Hire',
  funding_round: 'Funding Round',
  lease_registered: 'Lease Registered',
  govt_approval: 'Govt Approval',
  news_mention: 'News Mention',
}

export const TIER_COLORS: Record<DemandTier, string> = {
  CRITICAL: '#ef4444',
  HIGH: '#f97316',
  MEDIUM: '#eab308',
  WATCH: '#64748b',
}
