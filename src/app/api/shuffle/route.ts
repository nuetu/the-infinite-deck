import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const { deck_hash, shuffle_type, deck_state, entropy_bits, shuffle_depth } = await req.json()

  if (!deck_hash || !shuffle_type || !deck_state) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  }

  const supabase = createServiceClient()

  const { data, error } = await supabase.rpc('record_shuffle', {
    p_deck_hash:     deck_hash,
    p_shuffle_type:  shuffle_type,
    p_deck_state:    deck_state,
    p_entropy_bits:  entropy_bits ?? 0,
    p_shuffle_depth: shuffle_depth ?? 7,
  })

  if (error) {
    console.error('record_shuffle error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const r = data as {
    is_duplicate: boolean
    is_trivial:   boolean
    known_name:   string | null
    total:        number
    dupes:        number
    trivial_dupes: number
  }

  return NextResponse.json({
    is_duplicate:   r.is_duplicate,
    is_trivial:     r.is_trivial,
    known_name:     r.known_name ?? null,
    total:          r.total,
    unique:         r.total - r.dupes - r.trivial_dupes,
    dupes:          r.dupes,
    trivial_dupes:  r.trivial_dupes,
    hash:           deck_hash,
  })
}
