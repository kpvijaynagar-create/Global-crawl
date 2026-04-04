import { NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'

// Lightweight rescore — calls the scoring logic in JS
// For heavy rescoring, trigger the Python crawler via Railway webhook
export async function POST() {
  const client = getServiceClient()

  const { data: companies } = await client.from('companies').select('slug')
  if (!companies) return NextResponse.json({ error: 'No companies' }, { status: 500 })

  const WEIGHTS: Record<string, number> = {
    lease_registered: 40, jv_announcement: 25, merger_acquisition: 22,
    expansion_announcement: 20, regulatory_filing: 18, funding_round: 15,
    leadership_hire: 12, hiring: 10, govt_approval: 16, news_mention: 5,
  }

  for (const co of companies) {
    const { data: signals } = await client.from('signals').select('signal_type, signal_date, confidence, job_count').eq('company_slug', co.slug)
    if (!signals?.length) continue

    let raw = 0
    for (const sig of signals) {
      const base = WEIGHTS[sig.signal_type] || 5
      const days = Math.max(0, (Date.now() - new Date(sig.signal_date).getTime()) / 86400000)
      const decay = days <= 30 ? 1 : days <= 90 ? 0.8 : days <= 180 ? 0.55 : days <= 365 ? 0.3 : 0.1
      const conf = (sig.confidence || 70) / 100
      raw += base * decay * conf
    }

    const score = Math.min(100, Math.round(50 * Math.log1p(raw / 10)))
    const tier = score >= 75 ? 'CRITICAL' : score >= 50 ? 'HIGH' : score >= 30 ? 'MEDIUM' : 'WATCH'

    await client.from('companies').update({ demand_score: score, demand_tier: tier, last_updated: new Date().toISOString() }).eq('slug', co.slug)
  }

  return NextResponse.json({ ok: true, rescored: companies.length })
}
