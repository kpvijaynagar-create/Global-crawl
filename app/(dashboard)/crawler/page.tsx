'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { CrawlerRun } from '@/lib/types'
import { format, formatDistanceToNow } from 'date-fns'
import { Radio, CheckCircle, XCircle, Loader, RefreshCw } from 'lucide-react'
import clsx from 'clsx'

const SOURCE_LABELS: Record<string, string> = {
  rss_feeds: 'RSS Feeds (ET, BS, Mint, Reuters)',
  linkedin_jobs: 'LinkedIn Job Monitor',
  naukri_jobs: 'Naukri.com Jobs',
  mca_filings: 'MCA21 Filings',
  igr_scraper: 'IGR Maharashtra Leases',
}

export default function CrawlerPage() {
  const [runs, setRuns] = useState<CrawlerRun[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadRuns()
    // Realtime updates for crawler status
    const channel = supabase
      .channel('crawler-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'crawler_runs' }, () => loadRuns())
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [])

  async function loadRuns() {
    const { data } = await supabase.from('crawler_runs').select('*').order('started_at', { ascending: false }).limit(50)
    setRuns(data || [])
    setLoading(false)
  }

  // Group by source — latest run per source
  const latestBySource: Record<string, CrawlerRun> = {}
  runs.forEach(r => {
    if (!latestBySource[r.source]) latestBySource[r.source] = r
  })

  const totalSignals = runs.reduce((s, r) => s + (r.signals_created || 0), 0)
  const totalFetched = runs.reduce((s, r) => s + (r.articles_fetched || 0), 0)

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Crawler Status</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>Real-time ingestion pipeline monitor</p>
        </div>
        <button onClick={loadRuns} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm" style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Source Status Cards */}
      <div className="grid grid-cols-3 gap-4">
        {Object.entries(SOURCE_LABELS).map(([key, label]) => {
          const run = latestBySource[key]
          return (
            <div key={key} className="rounded-xl p-4" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-white">{label}</span>
                {!run ? <span className="w-2 h-2 rounded-full" style={{ background: 'var(--text-muted)' }} /> :
                  run.status === 'running' ? <Loader size={12} className="animate-spin" style={{ color: 'var(--accent)' }} /> :
                  run.status === 'completed' ? <CheckCircle size={12} style={{ color: '#22c55e' }} /> :
                  <XCircle size={12} style={{ color: '#ef4444' }} />
                }
              </div>
              {run ? (
                <>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Last run: {formatDistanceToNow(new Date(run.started_at), { addSuffix: true })}
                  </div>
                  <div className="flex gap-3 mt-2 text-xs">
                    <span style={{ color: 'var(--text-muted)' }}>Fetched: <span className="text-white">{run.articles_fetched}</span></span>
                    <span style={{ color: 'var(--text-muted)' }}>Signals: <span style={{ color: '#22c55e' }}>{run.signals_created}</span></span>
                  </div>
                  {run.errors && (
                    <div className="mt-2 text-xs px-2 py-1 rounded truncate" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
                      {run.errors}
                    </div>
                  )}
                </>
              ) : (
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Never run</div>
              )}
            </div>
          )
        })}

        {/* Totals */}
        <div className="rounded-xl p-4" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <div className="text-xs font-medium text-white mb-3">All-time Totals</div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span style={{ color: 'var(--text-muted)' }}>Articles fetched</span>
              <span className="text-white font-mono">{totalFetched.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span style={{ color: 'var(--text-muted)' }}>Signals created</span>
              <span style={{ color: '#22c55e' }} className="font-mono">{totalSignals.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span style={{ color: 'var(--text-muted)' }}>Crawler runs</span>
              <span className="text-white font-mono">{runs.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Run History */}
      <div className="rounded-xl overflow-hidden" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
        <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <span className="text-sm font-medium text-white">Run History</span>
        </div>
        <table className="w-full">
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Source', 'Status', 'Started', 'Duration', 'Fetched', 'Signals', 'Errors'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y" style={{ divideColor: 'var(--border)' }}>
            {loading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="h-3 rounded animate-pulse" style={{ background: 'var(--surface-2)', width: '60%' }} />
                    </td>
                  ))}
                </tr>
              ))
            ) : runs.map(run => {
              const duration = run.completed_at
                ? Math.round((new Date(run.completed_at).getTime() - new Date(run.started_at).getTime()) / 1000)
                : null
              return (
                <tr key={run.id} className="hover:bg-white/5 transition-colors">
                  <td className="px-4 py-3 text-xs text-white">{SOURCE_LABELS[run.source] || run.source}</td>
                  <td className="px-4 py-3">
                    <span className={clsx('text-xs px-2 py-0.5 rounded-full', {
                      'bg-green-500/10 text-green-400': run.status === 'completed',
                      'bg-blue-500/10 text-blue-400': run.status === 'running',
                      'bg-red-500/10 text-red-400': run.status === 'failed',
                    })}>
                      {run.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {format(new Date(run.started_at), 'MMM d, HH:mm')}
                  </td>
                  <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {duration ? `${duration}s` : '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-white font-mono">{run.articles_fetched}</td>
                  <td className="px-4 py-3 text-xs font-mono" style={{ color: '#22c55e' }}>{run.signals_created}</td>
                  <td className="px-4 py-3 text-xs max-w-xs truncate" style={{ color: run.errors ? '#ef4444' : 'var(--text-muted)' }}>
                    {run.errors || '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
