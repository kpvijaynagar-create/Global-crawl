import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const tier = searchParams.get('tier')
  const market = searchParams.get('market')
  const limit = parseInt(searchParams.get('limit') || '50')

  const client = getServiceClient()
  let query = client.from('companies').select('*').order('demand_score', { ascending: false }).limit(limit)

  if (tier && tier !== 'ALL') query = query.eq('demand_tier', tier)
  if (market && market !== 'ALL') query = query.contains('target_markets', [market])

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
