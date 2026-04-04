'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { Company } from '@/lib/types'
import { TierBadge } from '@/components/TierBadge'
import { ScoreBar } from '@/components/ScoreBar'
import Link from 'next/link'
import { Star, Bell, BellOff, Trash2 } from 'lucide-react'

export default function WatchlistPage() {
  const [items, setItems] = useState<(Company & { alert_enabled: boolean; notes?: string })[]>([])
  const [alerts, setAlerts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadWatchlist() }, [])

  async function loadWatchlist() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }

    const { data: wl } = await supabase.from('watchlists').select('*').eq('user_id', user.id)
    if (!wl?.length) { setLoading(false); return }

    const slugs = wl.map(w => w.company_slug)
    const { data: cos } = await supabase.from('companies').select('*').in('slug', slugs)

    const merged = (cos || []).map(co => ({
      ...co,
      alert_enabled: wl.find(w => w.company_slug === co.slug)?.alert_enabled ?? true,
      notes: wl.find(w => w.company_slug === co.slug)?.notes,
    }))
    setItems(merged)

    const { data: al } = await supabase.from('alerts').select('*').eq('user_id', user.id).eq('read', false).order('created_at', { ascending: false }).limit(20)
    setAlerts(al || [])
    setLoading(false)
  }

  async function removeFromWatchlist(slug: string) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('watchlists').delete().eq('user_id', user.id).eq('company_slug', slug)
    setItems(prev => prev.filter(i => i.slug !== slug))
  }

  async function toggleAlert(slug: string, current: boolean) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('watchlists').update({ alert_enabled: !current }).eq('user_id', user.id).eq('company_slug', slug)
    setItems(prev => prev.map(i => i.slug === slug ? { ...i, alert_enabled: !current } : i))
  }

  async function markAllRead() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('alerts').update({ read: true }).eq('user_id', user.id)
    setAlerts([])
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Watchlist</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>{items.length} companies watched</p>
        </div>
      </div>

      {/* Unread Alerts */}
      {alerts.length > 0 && (
        <div className="rounded-xl overflow-hidden" style={{ background: 'rgba(59,130,246,0.05)', border: '1px solid rgba(59,130,246,0.2)' }}>
          <div className="px-5 py-3 border-b flex items-center justify-between" style={{ borderColor: 'rgba(59,130,246,0.2)' }}>
            <div className="flex items-center gap-2">
              <Bell size={14} style={{ color: 'var(--accent)' }} />
              <span className="text-sm font-medium text-white">{alerts.length} new alerts</span>
            </div>
            <button onClick={markAllRead} className="text-xs" style={{ color: 'var(--accent)' }}>Mark all read</button>
          </div>
          <div className="divide-y max-h-48 overflow-y-auto" style={{ divideColor: 'rgba(59,130,246,0.1)' }}>
            {alerts.map(a => (
              <div key={a.id} className="px-5 py-3">
                <div className="text-sm text-white">{a.message}</div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{a.company_slug} · {new Date(a.created_at).toLocaleDateString()}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Watchlist */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 rounded-xl animate-pulse" style={{ background: 'var(--surface)' }} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl p-12 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <Star size={32} className="mx-auto mb-3" style={{ color: 'var(--text-muted)' }} />
          <div className="text-sm text-white mb-1">No companies watched yet</div>
          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Star companies from the Companies page to track them here</div>
          <Link href="/companies" className="inline-block mt-4 px-4 py-2 rounded-lg text-sm text-white" style={{ background: 'var(--accent)' }}>
            Browse Companies
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map(co => (
            <div key={co.slug} className="rounded-xl p-4" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <Link href={`/companies/${co.slug}`} className="text-sm font-medium text-white hover:text-blue-400 transition-colors">
                      {co.name}
                    </Link>
                    <TierBadge tier={co.demand_tier} />
                  </div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{co.sector}</div>
                </div>
                <div className="w-32">
                  <ScoreBar score={co.demand_score} tier={co.demand_tier} />
                </div>
                <div className="text-sm font-bold text-white w-8 text-right">{co.demand_score}</div>
                <button
                  onClick={() => toggleAlert(co.slug, co.alert_enabled)}
                  className="p-2 rounded-lg transition-all"
                  style={{ background: 'var(--surface-2)', color: co.alert_enabled ? 'var(--accent)' : 'var(--text-muted)' }}
                  title={co.alert_enabled ? 'Alerts on' : 'Alerts off'}
                >
                  {co.alert_enabled ? <Bell size={14} /> : <BellOff size={14} />}
                </button>
                <button
                  onClick={() => removeFromWatchlist(co.slug)}
                  className="p-2 rounded-lg transition-all hover:text-red-400"
                  style={{ background: 'var(--surface-2)', color: 'var(--text-muted)' }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              {co.notes && (
                <div className="mt-2 text-xs px-3 py-2 rounded" style={{ background: 'var(--surface-2)', color: 'var(--text-muted)' }}>
                  {co.notes}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
