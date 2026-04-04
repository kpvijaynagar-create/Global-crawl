'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import type { Company, Signal, LeaseRecord } from '@/lib/types'
import { TierBadge } from '@/components/TierBadge'
import { ScoreBar } from '@/components/ScoreBar'
import { SignalIcon } from '@/components/SignalIcon'
import { SIGNAL_TYPE_LABELS } from '@/lib/types'
import { formatDistanceToNow, format } from 'date-fns'
import { ArrowLeft, Star, ExternalLink, CheckCircle, AlertCircle, Building2 } from 'lucide-react'
import Link from 'next/link'
import clsx from 'clsx'

export default function CompanyDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const [company, setCompany] = useState<Company | null>(null)
  const [signals, setSignals] = useState<Signal[]>([])
  const [leases, setLeases] = useState<LeaseRecord[]>([])
  const [watched, setWatched] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!slug) return
    loadCompany()
    checkWatchlist()
  }, [slug])

  async function loadCompany() {
    const [coRes, sigRes, lrRes] = await Promise.all([
      supabase.from('companies').select('*').eq('slug', slug).single(),
      supabase.from('signals').select('*').eq('company_slug', slug).order('signal_date', { ascending: false }),
      supabase.from('lease_records').select('*').eq('company_slug', slug).order('lease_date', { ascending: false }),
    ])
    setCompany(coRes.data)
    setSignals(sigRes.data || [])
    setLeases(lrRes.data || [])
    setLoading(false)
  }

  async function checkWatchlist() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase.from('watchlists').select('id').eq('user_id', user.id).eq('company_slug', slug).single()
    setWatched(!!data)
  }

  async function toggleWatch() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    if (watched) {
      await supabase.from('watchlists').delete().eq('user_id', user.id).eq('company_slug', slug)
    } else {
      await supabase.from('watchlists').insert({ user_id: user.id, company_slug: slug })
    }
    setWatched(!watched)
  }

  if (loading) return (
    <div className="p-6 space-y-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-12 rounded-xl animate-pulse" style={{ background: 'var(--surface)' }} />
      ))}
    </div>
  )

  if (!company) return (
    <div className="p-6 text-center" style={{ color: 'var(--text-muted)' }}>Company not found.</div>
  )

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      {/* Back */}
      <Link href="/companies" className="flex items-center gap-2 text-sm transition-colors hover:text-white" style={{ color: 'var(--text-muted)' }}>
        <ArrowLeft size={14} /> Back to Companies
      </Link>

      {/* Header */}
      <div className="rounded-xl p-6" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold text-white">{company.name}</h1>
              <TierBadge tier={company.demand_tier} size="lg" />
            </div>
            <div className="flex items-center gap-4 text-sm" style={{ color: 'var(--text-muted)' }}>
              <span>{company.sector}</span>
              {company.hq && <span>· {company.hq}</span>}
              <span>· Updated {formatDistanceToNow(new Date(company.last_updated), { addSuffix: true })}</span>
            </div>
            {company.description && (
              <p className="mt-3 text-sm" style={{ color: 'var(--text-muted)' }}>{company.description}</p>
            )}
          </div>
          <button
            onClick={toggleWatch}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all"
            style={{
              background: watched ? 'rgba(234,179,8,0.1)' : 'var(--surface-2)',
              border: `1px solid ${watched ? 'rgba(234,179,8,0.4)' : 'var(--border)'}`,
              color: watched ? '#eab308' : 'var(--text-muted)',
            }}
          >
            <Star size={14} fill={watched ? '#eab308' : 'none'} />
            {watched ? 'Watching' : 'Watch'}
          </button>
        </div>

        {/* Score + Stats */}
        <div className="grid grid-cols-4 gap-4 mt-6">
          <div className="col-span-2">
            <div className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Demand Score</div>
            <div className="flex items-center gap-3">
              <span className="text-4xl font-bold text-white">{company.demand_score}</span>
              <div className="flex-1">
                <ScoreBar score={company.demand_score} tier={company.demand_tier} height={8} />
              </div>
            </div>
          </div>
          <div>
            <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Est. Space Demand</div>
            <div className="text-lg font-semibold text-white">
              {company.est_sqft_min ? `${(company.est_sqft_min / 1000).toFixed(0)}k–${(company.est_sqft_max / 1000).toFixed(0)}k` : '—'}
            </div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>sqft</div>
          </div>
          <div>
            <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Target Markets</div>
            <div className="flex flex-wrap gap-1 mt-1">
              {(company.target_markets || []).map(m => (
                <span key={m} className="text-xs px-2 py-0.5 rounded" style={{ background: 'var(--surface-2)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>{m}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Confirmed Leases */}
      {leases.length > 0 && (
        <div className="rounded-xl overflow-hidden" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <div className="px-5 py-4 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
            <Building2 size={14} style={{ color: '#22c55e' }} />
            <span className="text-sm font-medium text-white">Confirmed Leases</span>
            <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e' }}>IGR Verified</span>
          </div>
          <div className="divide-y" style={{ divideColor: 'var(--border)' }}>
            {leases.map(lr => (
              <div key={lr.id} className="px-5 py-4 grid grid-cols-5 gap-4">
                <div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Date</div>
                  <div className="text-sm text-white mt-0.5">{format(new Date(lr.lease_date), 'MMM d, yyyy')}</div>
                </div>
                <div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Area</div>
                  <div className="text-sm text-white mt-0.5">{lr.area_sqft.toLocaleString()} sqft</div>
                </div>
                <div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Rent/sqft</div>
                  <div className="text-sm text-white mt-0.5">₹{lr.rent_per_sqft}/mo</div>
                </div>
                <div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Market</div>
                  <div className="text-sm text-white mt-0.5">{lr.micro_market}</div>
                </div>
                <div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Source</div>
                  <div className="text-sm mt-0.5" style={{ color: '#22c55e' }}>{lr.source}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Signal Chain Timeline */}
      <div className="rounded-xl overflow-hidden" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
        <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <span className="text-sm font-medium text-white">Signal Chain Timeline</span>
          <span className="text-xs ml-2" style={{ color: 'var(--text-muted)' }}>{signals.length} signals</span>
        </div>
        <div className="p-5">
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-4 top-0 bottom-0 w-px" style={{ background: 'var(--border)' }} />

            <div className="space-y-6">
              {signals.map((sig, i) => (
                <div key={sig.id} className="relative flex gap-4 pl-10">
                  {/* Dot */}
                  <div
                    className="absolute left-2.5 w-3 h-3 rounded-full border-2 flex-shrink-0 mt-1"
                    style={{
                      background: sig.signal_type === 'lease_registered' ? '#22c55e' : 'var(--bg)',
                      borderColor: sig.signal_type === 'lease_registered' ? '#22c55e' : 'var(--accent)',
                    }}
                  />

                  <div className="flex-1 rounded-lg p-4" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <SignalIcon type={sig.signal_type} size={12} />
                          <span className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
                            {SIGNAL_TYPE_LABELS[sig.signal_type]}
                          </span>
                          {sig.verified ? (
                            <CheckCircle size={11} style={{ color: '#22c55e' }} />
                          ) : (
                            <AlertCircle size={11} style={{ color: '#eab308' }} />
                          )}
                        </div>
                        <div className="text-sm font-medium text-white">{sig.headline}</div>
                        {sig.detail && (
                          <p className="text-xs mt-1.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>{sig.detail}</p>
                        )}
                        {!sig.verified && sig.inferred_note && (
                          <div className="mt-2 text-xs px-2 py-1 rounded" style={{ background: 'rgba(234,179,8,0.1)', color: '#eab308' }}>
                            ⚠ Inferred: {sig.inferred_note}
                          </div>
                        )}
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="text-xs text-white">{format(new Date(sig.signal_date), 'MMM d, yyyy')}</div>
                        <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{sig.source}</div>
                        {sig.source_url && (
                          <a href={sig.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs mt-1 hover:text-blue-400 transition-colors" style={{ color: 'var(--text-muted)' }}>
                            Source <ExternalLink size={10} />
                          </a>
                        )}
                        <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                          Confidence: {sig.confidence}%
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
