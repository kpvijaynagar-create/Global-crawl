'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { MicroMarketStat, Company } from '@/lib/types'
import { TierBadge } from '@/components/TierBadge'
import Link from 'next/link'

// Mumbai micro-market approximate positions for visual heatmap
const MARKET_POSITIONS: Record<string, { x: number; y: number; label: string }> = {
  'Nariman Point':  { x: 20, y: 75, label: 'Nariman Point' },
  'BKC':            { x: 45, y: 55, label: 'BKC' },
  'Worli':          { x: 30, y: 60, label: 'Worli' },
  'Lower Parel':    { x: 35, y: 65, label: 'Lower Parel' },
  'Andheri':        { x: 40, y: 35, label: 'Andheri' },
  'Goregaon':       { x: 38, y: 25, label: 'Goregaon' },
  'Powai':          { x: 60, y: 40, label: 'Powai' },
  'Thane':          { x: 75, y: 30, label: 'Thane' },
  'Navi Mumbai':    { x: 70, y: 65, label: 'Navi Mumbai' },
}

function tierColor(score: number): string {
  if (score >= 75) return '#ef4444'
  if (score >= 50) return '#f97316'
  if (score >= 30) return '#eab308'
  return '#3b82f6'
}

export default function HeatmapPage() {
  const [stats, setStats] = useState<MicroMarketStat[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [companies, setCompanies] = useState<Company[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadStats() }, [])

  useEffect(() => {
    if (!selected) return
    supabase.from('companies')
      .select('*')
      .contains('target_markets', [selected])
      .order('demand_score', { ascending: false })
      .limit(10)
      .then(({ data }) => setCompanies(data || []))
  }, [selected])

  async function loadStats() {
    const { data } = await supabase.from('micro_market_stats').select('*')
    setStats(data || [])
    setLoading(false)
  }

  const maxSqft = Math.max(...stats.map(s => s.total_est_sqft), 1)

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-white">Demand Heatmap</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>Mumbai micro-market demand intensity</p>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Visual Map */}
        <div className="col-span-2 rounded-xl overflow-hidden relative" style={{ background: 'var(--surface)', border: '1px solid var(--border)', minHeight: 480 }}>
          <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
            <span className="text-sm font-medium text-white">Mumbai — Click a market to drill down</span>
          </div>
          <div className="relative" style={{ height: 420 }}>
            {/* Simple SVG map background */}
            <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full opacity-10">
              {/* Rough Mumbai coastline shape */}
              <path d="M15,90 Q20,85 18,75 Q22,65 20,55 Q25,45 30,40 Q35,30 38,20 Q42,15 45,10 Q50,8 55,12 Q65,20 70,30 Q78,35 80,45 Q82,55 78,65 Q75,75 70,80 Q60,88 50,90 Q35,92 15,90Z" fill="#3b82f6" />
            </svg>

            {/* Market bubbles */}
            {stats.map(stat => {
              const pos = MARKET_POSITIONS[stat.market]
              if (!pos) return null
              const score = stat.avg_demand_score
              const color = tierColor(score)
              const size = 20 + (stat.active_companies * 4)
              const isSelected = selected === stat.market

              return (
                <button
                  key={stat.market}
                  onClick={() => setSelected(isSelected ? null : stat.market)}
                  className="absolute transform -translate-x-1/2 -translate-y-1/2 transition-all"
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                >
                  <div
                    className="rounded-full flex items-center justify-center font-bold text-white transition-all"
                    style={{
                      width: size,
                      height: size,
                      background: color,
                      opacity: isSelected ? 1 : 0.75,
                      boxShadow: isSelected ? `0 0 20px ${color}` : `0 0 8px ${color}60`,
                      fontSize: size > 40 ? 11 : 9,
                    }}
                  >
                    {Math.round(score)}
                  </div>
                  <div className="text-center mt-1 text-xs whitespace-nowrap" style={{ color: 'var(--text-muted)', fontSize: 9 }}>
                    {pos.label}
                  </div>
                </button>
              )
            })}

            {/* Legend */}
            <div className="absolute bottom-4 right-4 flex items-center gap-3">
              {[['CRITICAL', '#ef4444'], ['HIGH', '#f97316'], ['MEDIUM', '#eab308'], ['WATCH', '#3b82f6']].map(([label, color]) => (
                <div key={label} className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full" style={{ background: color }} />
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Market Stats List */}
        <div className="space-y-3">
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-20 rounded-xl animate-pulse" style={{ background: 'var(--surface)' }} />
            ))
          ) : stats.sort((a, b) => b.avg_demand_score - a.avg_demand_score).map(stat => (
            <button
              key={stat.market}
              onClick={() => setSelected(selected === stat.market ? null : stat.market)}
              className="w-full text-left rounded-xl p-4 transition-all"
              style={{
                background: selected === stat.market ? 'var(--surface-2)' : 'var(--surface)',
                border: `1px solid ${selected === stat.market ? 'var(--accent)' : 'var(--border)'}`,
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-white">{stat.market}</span>
                <span className="text-sm font-bold" style={{ color: tierColor(stat.avg_demand_score) }}>
                  {Math.round(stat.avg_demand_score)}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full overflow-hidden mb-2" style={{ background: 'var(--surface-2)' }}>
                <div
                  className="h-full rounded-full"
                  style={{ width: `${stat.avg_demand_score}%`, background: tierColor(stat.avg_demand_score) }}
                />
              </div>
              <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                <span>{stat.active_companies} cos</span>
                <span>{(stat.total_est_sqft / 1000).toFixed(0)}k sqft</span>
                <span className="text-red-400">{stat.critical_count} critical</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Drill-down companies */}
      {selected && companies.length > 0 && (
        <div className="rounded-xl overflow-hidden" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
            <span className="text-sm font-medium text-white">Companies targeting {selected}</span>
          </div>
          <div className="divide-y" style={{ divideColor: 'var(--border)' }}>
            {companies.map(co => (
              <Link key={co.slug} href={`/companies/${co.slug}`} className="flex items-center gap-4 px-5 py-3 hover:bg-white/5 transition-colors">
                <div className="flex-1 text-sm font-medium text-white">{co.name}</div>
                <TierBadge tier={co.demand_tier} />
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {co.est_sqft_max ? `${(co.est_sqft_max / 1000).toFixed(0)}k sqft` : '—'}
                </div>
                <div className="text-sm font-bold" style={{ color: tierColor(co.demand_score) }}>{co.demand_score}</div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
