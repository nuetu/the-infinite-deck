import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const limit = Math.min(Number(req.nextUrl.searchParams.get('limit') ?? 20), 100)
  const supabase = createServiceClient()

  const { data, error } = await supabase
    .from('shuffles')
    .select('id, shuffled_at, shuffle_type, deck_hash, entropy_bits')
    .order('shuffled_at', { ascending: false })
    .limit(limit)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Count occurrences of each hash to detect duplicates
  const hashCounts = new Map<string, number>()
  for (const row of data) {
    hashCounts.set(row.deck_hash, (hashCounts.get(row.deck_hash) ?? 0) + 1)
  }

  const rows = data.map(row => ({
    id:           row.id,
    shuffled_at:  row.shuffled_at,
    shuffle_type: row.shuffle_type,
    deck_hash:    (row.deck_hash as string).slice(0, 16),
    entropy_bits: Number(row.entropy_bits),
    is_duplicate: (hashCounts.get(row.deck_hash) ?? 1) > 1,
  }))

  return NextResponse.json(rows)
}
