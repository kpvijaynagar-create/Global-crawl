import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const company_slug = searchParams.get('company')
  const type = searchParams.get('type')
  const limit = parseInt(searchParams.get('limit') || '50')

  const client = getServiceClient()
  let query = client.from('signals').select('*, companies(name, slug, demand_tier)').order('signal_date', { ascending: false }).limit(limit)

  if (company_slug) query = query.eq('company_slug', company_slug)
  if (type) query = query.eq('signal_type', type)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// Crawler pushes signals via POST (authenticated with service role key in header)
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json()
  const client = getServiceClient()

  // Upsert company if needed
  if (body.company_name && body.company_slug) {
    await client.from('companies').upsert({
      slug: body.company_slug,
      name: body.company_name,
      sector: body.sector || 'Unknown',
      demand_score: 0,
      demand_tier: 'WATCH',
      target_markets: body.micro_markets || [],
    }, { onConflict: 'slug', ignoreDuplicates: true })
  }

  const { data, error } = await client.from('signals').insert({
    company_slug: body.company_slug,
    signal_date: body.signal_date,
    signal_type: body.signal_type,
    headline: body.headline,
    detail: body.detail,
    source: body.source,
    source_url: body.source_url,
    verified: body.verified ?? false,
    confidence: body.confidence ?? 50,
    raw_text: body.raw_text,
    job_count: body.job_count,
  })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
