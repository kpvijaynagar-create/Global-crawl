'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { Company, MicroMarketStat, CrawlerRun } from '@/lib/types'
import { TierBadge } from '@/components/TierBadge'
import { ScoreBar } from '@/components/ScoreBar'
import { SignalIcon } from '@/components/SignalIcon'
import { formatDistanceToNow } from 'date-fns'
import Link from 'next/link'
import { Activity, TrendingUp, Building2, Radio, RefreshCw } from 'lucide-react'

export default function DashboardPage() {
  const [companies, setCompanies] = useState<Company[]>([])
  const [stats, setStats] = useState<MicroMarketStat[]>([])
  const [recentSignals, setRecentSignals] = useState<any[]>([])
  const [lastRun, setLastRun] = useState<CrawlerRun | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()

    // Supabase Realtime — live signal updates
    const channel = supabase
      .channel('signals-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'signals' }, (payload) => {
        setRecentSignals(prev => [payload.new, ...prev].slice(0, 20))
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  async function loadData() {
    setLoading(true)
    const [coRes, statsRes, sigRes, runRes] = await Promise.all([
      supabase.from('companies').select('*').order('demand_score', { ascending: false }).limit(20),
      supabase.from('micro_market_stats').select('*').order('avg_demand_score', { ascending: false }),
      supabase.from('signals').select('*, companies(name,slug)').order('signal_date', { ascending: false }).limit(20),
      supabase.from('crawler_runs').select('*').order('started_at', { ascending: false }).limit(1).single(),
    ])
    setCompanies(coRes.data || [])
    setStats(statsRes.data || [])
    setRecentSignals(sigRes.data || [])
    setLastRun(runRes.data || null)
    setLoading(false)
  }

  const criticalCount = companies.filter(c => c.demand_tier === 'CRITICAL').length
  const highCount = companies.filter(c => c.demand_tier === 'HIGH').length
  const totalSqft = companies.reduce((s, c) => s + (c.est_sqft_max || 0), 0)

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Signal Feed</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Real-time demand intelligence — Mumbai CRE
          </p>
        </div>
        <button onClick={loadData} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-all hover:text-white" style={{ background: 'var(--surface-2)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Critical Demand', value: criticalCount, sub: 'companies', color: '#ef4444', icon: Activity },
          { label: 'High Demand', value: highCount, sub: 'companies', color: '#f97316', icon: TrendingUp },
          { label: 'Est. Demand', value: `${(totalSqft / 1_000_000).toFixed(1)}M`, sub: 'sqft tracked', color: '#3b82f6', icon: Building2 },
          { label: 'Crawler', value: lastRun?.status || '—', sub: lastRun ? formatDistanceToNow(new Date(lastRun.started_at), { addSuffix: true }) : 'never', color: '#22c55e', icon: Radio },
        ].map(({ label, value, sub, color, icon: Icon }) => (
          <div key={label} className="rounded-xl p-4" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</span>
              <Icon size={14} style={{ color }} />
            </div>
            <div className="text-2xl font-bold text-white">{loading ? '—' : value}</div>
            <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{sub}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Company Signal Feed */}
        <div className="col-span-2 rounded-xl overflow-hidden" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
            <span className="text-sm font-medium text-white">Top Demand Companies</span>
            <Link href="/companies" className="text-xs" style={{ color: 'var(--accent)' }}>View all →</Link>
          </div>
          <div className="divide-y" style={{ divideColor: 'var(--border)' }}>
            {loading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="px-5 py-3 animate-pulse flex items-center gap-4">
                  <div className="w-32 h-3 rounded" style={{ background: 'var(--surface-2)' }} />
                  <div className="flex-1 h-2 rounded" style={{ background: 'var(--surface-2)' }} />
                </div>
              ))
            ) : companies.map(co => (
              <Link key={co.slug} href={`/companies/${co.slug}`} className="flex items-center gap-4 px-5 py-3 hover:bg-white/5 transition-colors">
                <div className="w-36 truncate text-sm text-white font-medium">{co.name}</div>
                <TierBadge tier={co.demand_tier} />
                <div className="flex-1">
                  <ScoreBar score={co.demand_score} tier={co.demand_tier} />
                </div>
                <div className="text-xs w-10 text-right font-mono" style={{ color: 'var(--text-muted)' }}>{co.demand_score}</div>
                <div className="text-xs w-24 text-right" style={{ color: 'var(--text-muted)' }}>
                  {co.est_sqft_max ? `${(co.est_sqft_max / 1000).toFixed(0)}k sqft` : '—'}
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {/* Recent Signals */}
          <div className="rounded-xl overflow-hidden" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <div className="px-4 py-3 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
              <span className="w-2 h-2 rounded-full bg-green-400 live-dot" />
              <span className="text-sm font-medium text-white">Live Signals</span>
            </div>
            <div className="divide-y max-h-64 overflow-y-auto" style={{ divideColor: 'var(--border)' }}>
              {recentSignals.slice(0, 10).map((sig: any) => (
                <div key={sig.id} className="px-4 py-2.5">
                  <div className="flex items-start gap-2">
                    <SignalIcon type={sig.signal_type} size={12} />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-white truncate">{sig.headline}</div>
                      <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {sig.companies?.name || sig.company_slug} · {sig.source}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Market Heatmap Mini */}
          <div className="rounded-xl overflow-hidden" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <div className="px-4 py-3 border-b" style={{ borderColor: 'var(--border)' }}>
              <span className="text-sm font-medium text-white">Market Demand</span>
            </div>
            <div className="p-4 space-y-2">
              {stats.slice(0, 6).map(s => (
                <div key={s.market} className="flex items-center gap-3">
                  <div className="text-xs w-24 truncate" style={{ color: 'var(--text-muted)' }}>{s.market}</div>
                  <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-2)' }}>
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${s.avg_demand_score}%`,
                        background: s.avg_demand_score >= 75 ? '#ef4444' : s.avg_demand_score >= 50 ? '#f97316' : '#3b82f6'
                      }}
                    />
                  </div>
                  <div className="text-xs w-6 text-right font-mono" style={{ color: 'var(--text-muted)' }}>{Math.round(s.avg_demand_score)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
