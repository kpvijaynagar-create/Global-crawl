'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { Company, DemandTier, MicroMarket } from '@/lib/types'
import { TierBadge } from '@/components/TierBadge'
import { ScoreBar } from '@/components/ScoreBar'
import Link from 'next/link'
import { Search, SlidersHorizontal, Star } from 'lucide-react'
import clsx from 'clsx'

const TIERS: DemandTier[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'WATCH']
const MARKETS: MicroMarket[] = ['BKC', 'Worli', 'Lower Parel', 'Nariman Point', 'Goregaon', 'Andheri', 'Powai', 'Navi Mumbai', 'Thane']

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([])
  const [filtered, setFiltered] = useState<Company[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [tierFilter, setTierFilter] = useState<DemandTier | 'ALL'>('ALL')
  const [marketFilter, setMarketFilter] = useState<MicroMarket | 'ALL'>('ALL')
  const [watchlist, setWatchlist] = useState<Set<string>>(new Set())

  useEffect(() => {
    loadCompanies()
    loadWatchlist()
  }, [])

  useEffect(() => {
    let result = companies
    if (search) result = result.filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || c.sector.toLowerCase().includes(search.toLowerCase()))
    if (tierFilter !== 'ALL') result = result.filter(c => c.demand_tier === tierFilter)
    if (marketFilter !== 'ALL') result = result.filter(c => c.target_markets?.includes(marketFilter))
    setFiltered(result)
  }, [companies, search, tierFilter, marketFilter])

  async function loadCompanies() {
    const { data } = await supabase.from('companies').select('*').order('demand_score', { ascending: false })
    setCompanies(data || [])
    setFiltered(data || [])
    setLoading(false)
  }

  async function loadWatchlist() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase.from('watchlists').select('company_slug').eq('user_id', user.id)
    setWatchlist(new Set(data?.map(w => w.company_slug) || []))
  }

  async function toggleWatch(slug: string) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    if (watchlist.has(slug)) {
      await supabase.from('watchlists').delete().eq('user_id', user.id).eq('company_slug', slug)
      setWatchlist(prev => { const s = new Set(prev); s.delete(slug); return s })
    } else {
      await supabase.from('watchlists').insert({ user_id: user.id, company_slug: slug })
      setWatchlist(prev => new Set([...prev, slug]))
    }
  }

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-white">Companies</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>{filtered.length} companies tracked</p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search company or sector..."
            className="pl-9 pr-4 py-2 rounded-lg text-sm outline-none w-64"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)' }}
          />
        </div>

        <div className="flex items-center gap-1">
          {(['ALL', ...TIERS] as const).map(t => (
            <button
              key={t}
              onClick={() => setTierFilter(t)}
              className={clsx('px-3 py-1.5 rounded-lg text-xs font-medium transition-all', tierFilter === t ? 'text-white' : '')}
              style={{
                background: tierFilter === t ? 'var(--accent-glow)' : 'var(--surface)',
                border: `1px solid ${tierFilter === t ? 'var(--accent)' : 'var(--border)'}`,
                color: tierFilter === t ? 'white' : 'var(--text-muted)',
              }}
            >
              {t}
            </button>
          ))}
        </div>

        <select
          value={marketFilter}
          onChange={e => setMarketFilter(e.target.value as any)}
          className="px-3 py-2 rounded-lg text-sm outline-none"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)' }}
        >
          <option value="ALL">All Markets</option>
          {MARKETS.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
        <table className="w-full">
          <thead>
            <tr style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
              {['Company', 'Sector', 'Tier', 'Score', 'Est. Demand', 'Markets', 'Signals', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y" style={{ divideColor: 'var(--border)' }}>
            {loading ? (
              Array.from({ length: 10 }).map((_, i) => (
                <tr key={i} style={{ background: 'var(--surface)' }}>
                  {Array.from({ length: 8 }).map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="h-3 rounded animate-pulse" style={{ background: 'var(--surface-2)', width: `${40 + Math.random() * 40}%` }} />
                    </td>
                  ))}
                </tr>
              ))
            ) : filtered.map(co => (
              <tr key={co.slug} className="hover:bg-white/5 transition-colors" style={{ background: 'var(--surface)' }}>
                <td className="px-4 py-3">
                  <Link href={`/companies/${co.slug}`} className="text-sm font-medium text-white hover:text-blue-400 transition-colors">
                    {co.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>{co.sector}</td>
                <td className="px-4 py-3"><TierBadge tier={co.demand_tier} /></td>
                <td className="px-4 py-3 w-32">
                  <div className="flex items-center gap-2">
                    <ScoreBar score={co.demand_score} tier={co.demand_tier} />
                    <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>{co.demand_score}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                  {co.est_sqft_max ? `${(co.est_sqft_min / 1000).toFixed(0)}k–${(co.est_sqft_max / 1000).toFixed(0)}k sqft` : '—'}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {(co.target_markets || []).slice(0, 2).map(m => (
                      <span key={m} className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--surface-2)', color: 'var(--text-muted)' }}>{m}</span>
                    ))}
                    {(co.target_markets || []).length > 2 && (
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>+{co.target_markets.length - 2}</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>—</td>
                <td className="px-4 py-3">
                  <button onClick={() => toggleWatch(co.slug)} className="p-1 rounded transition-colors hover:text-yellow-400">
                    <Star size={14} fill={watchlist.has(co.slug) ? '#eab308' : 'none'} color={watchlist.has(co.slug) ? '#eab308' : 'var(--text-muted)'} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
