'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { Signal, Company } from '@/lib/types'
import { SIGNAL_TYPE_LABELS } from '@/lib/types'
import { TierBadge } from '@/components/TierBadge'
import { CheckCircle, XCircle, Plus, RefreshCw } from 'lucide-react'

export default function AdminPage() {
  const [pendingSignals, setPendingSignals] = useState<Signal[]>([])
  const [companies, setCompanies] = useState<Company[]>([])
  const [loading, setLoading] = useState(true)
  const [newSignal, setNewSignal] = useState({
    company_slug: '', signal_date: '', signal_type: 'hiring',
    headline: '', detail: '', source: '', source_url: '', confidence: 80, verified: true,
  })

  useEffect(() => { loadData() }, [])

  async function loadData() {
    const [sigRes, coRes] = await Promise.all([
      supabase.from('signals').select('*').eq('verified', false).order('crawled_at', { ascending: false }).limit(50),
      supabase.from('companies').select('*').order('demand_score', { ascending: false }),
    ])
    setPendingSignals(sigRes.data || [])
    setCompanies(coRes.data || [])
    setLoading(false)
  }

  async function approveSignal(id: string) {
    await supabase.from('signals').update({ verified: true }).eq('id', id)
    setPendingSignals(prev => prev.filter(s => s.id !== id))
  }

  async function rejectSignal(id: string) {
    await supabase.from('signals').delete().eq('id', id)
    setPendingSignals(prev => prev.filter(s => s.id !== id))
  }

  async function addSignal() {
    if (!newSignal.company_slug || !newSignal.headline) return
    await supabase.from('signals').insert(newSignal)
    setNewSignal({ company_slug: '', signal_date: '', signal_type: 'hiring', headline: '', detail: '', source: '', source_url: '', confidence: 80, verified: true })
    loadData()
  }

  async function triggerRescore() {
    await fetch('/api/admin/rescore', { method: 'POST' })
    alert('Rescore triggered')
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Admin Panel</h1>
        <button onClick={triggerRescore} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-white" style={{ background: 'var(--accent)' }}>
          <RefreshCw size={14} /> Rescore All
        </button>
      </div>

      {/* Add Signal Manually */}
      <div className="rounded-xl p-5" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
        <div className="text-sm font-medium text-white mb-4 flex items-center gap-2">
          <Plus size={14} /> Add Signal Manually
        </div>
        <div className="grid grid-cols-3 gap-3">
          <select
            value={newSignal.company_slug}
            onChange={e => setNewSignal(p => ({ ...p, company_slug: e.target.value }))}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', color: 'var(--text)' }}
          >
            <option value="">Select company...</option>
            {companies.map(co => <option key={co.slug} value={co.slug}>{co.name}</option>)}
          </select>
          <input
            type="date"
            value={newSignal.signal_date}
            onChange={e => setNewSignal(p => ({ ...p, signal_date: e.target.value }))}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', color: 'var(--text)' }}
          />
          <select
            value={newSignal.signal_type}
            onChange={e => setNewSignal(p => ({ ...p, signal_type: e.target.value }))}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', color: 'var(--text)' }}
          >
            {Object.entries(SIGNAL_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <input
            placeholder="Headline *"
            value={newSignal.headline}
            onChange={e => setNewSignal(p => ({ ...p, headline: e.target.value }))}
            className="col-span-2 px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', color: 'var(--text)' }}
          />
          <input
            placeholder="Source (e.g. Economic Times)"
            value={newSignal.source}
            onChange={e => setNewSignal(p => ({ ...p, source: e.target.value }))}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', color: 'var(--text)' }}
          />
          <textarea
            placeholder="Detail (2-3 sentences)"
            value={newSignal.detail}
            onChange={e => setNewSignal(p => ({ ...p, detail: e.target.value }))}
            rows={2}
            className="col-span-2 px-3 py-2 rounded-lg text-sm outline-none resize-none"
            style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', color: 'var(--text)' }}
          />
          <input
            placeholder="Source URL (optional)"
            value={newSignal.source_url}
            onChange={e => setNewSignal(p => ({ ...p, source_url: e.target.value }))}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', color: 'var(--text)' }}
          />
        </div>
        <button
          onClick={addSignal}
          className="mt-3 px-4 py-2 rounded-lg text-sm text-white transition-all hover:opacity-90"
          style={{ background: 'var(--accent)' }}
        >
          Add Signal
        </button>
      </div>

      {/* Pending Crawler Signals (unverified) */}
      <div className="rounded-xl overflow-hidden" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
        <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <span className="text-sm font-medium text-white">Pending Review</span>
          <span className="text-xs ml-2" style={{ color: 'var(--text-muted)' }}>{pendingSignals.length} unverified crawler signals</span>
        </div>
        {pendingSignals.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            No pending signals — all clear
          </div>
        ) : (
          <div className="divide-y" style={{ divideColor: 'var(--border)' }}>
            {pendingSignals.map(sig => (
              <div key={sig.id} className="px-5 py-4 flex items-start gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs px-2 py-0.5 rounded" style={{ background: 'var(--surface-2)', color: 'var(--text-muted)' }}>
                      {SIGNAL_TYPE_LABELS[sig.signal_type]}
                    </span>
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{sig.company_slug}</span>
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>· {sig.signal_date}</span>
                  </div>
                  <div className="text-sm text-white">{sig.headline}</div>
                  {sig.detail && <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{sig.detail}</div>}
                  <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Source: {sig.source} · Confidence: {sig.confidence}%</div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => approveSignal(sig.id)} className="p-2 rounded-lg transition-all hover:bg-green-500/20" style={{ color: '#22c55e' }}>
                    <CheckCircle size={16} />
                  </button>
                  <button onClick={() => rejectSignal(sig.id)} className="p-2 rounded-lg transition-all hover:bg-red-500/20" style={{ color: '#ef4444' }}>
                    <XCircle size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Company Score Overview */}
      <div className="rounded-xl overflow-hidden" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
        <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <span className="text-sm font-medium text-white">All Companies</span>
        </div>
        <table className="w-full">
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Company', 'Sector', 'Tier', 'Score', 'Markets', 'Last Updated'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y" style={{ divideColor: 'var(--border)' }}>
            {companies.map(co => (
              <tr key={co.slug} className="hover:bg-white/5 transition-colors">
                <td className="px-4 py-3 text-sm text-white">{co.name}</td>
                <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>{co.sector}</td>
                <td className="px-4 py-3"><TierBadge tier={co.demand_tier} /></td>
                <td className="px-4 py-3 text-sm font-bold text-white">{co.demand_score}</td>
                <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>{(co.target_markets || []).join(', ')}</td>
                <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>{new Date(co.last_updated).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
