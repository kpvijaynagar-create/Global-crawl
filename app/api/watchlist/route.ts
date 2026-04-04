import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

function getClient() {
  const cookieStore = cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { get: (n: string) => cookieStore.get(n)?.value } }
  )
}

export async function GET() {
  const client = getClient()
  const { data: { user } } = await client.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data } = await client.from('watchlists').select('*, companies(*)').eq('user_id', user.id)
  return NextResponse.json(data || [])
}

export async function POST(req: NextRequest) {
  const client = getClient()
  const { data: { user } } = await client.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { company_slug, notes } = await req.json()
  const { data, error } = await client.from('watchlists').upsert(
    { user_id: user.id, company_slug, notes },
    { onConflict: 'user_id,company_slug' }
  )
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}

export async function DELETE(req: NextRequest) {
  const client = getClient()
  const { data: { user } } = await client.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { company_slug } = await req.json()
  await client.from('watchlists').delete().eq('user_id', user.id).eq('company_slug', company_slug)
  return NextResponse.json({ ok: true })
}
