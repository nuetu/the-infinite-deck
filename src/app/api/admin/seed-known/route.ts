/**
 * POST /api/admin/seed-known
 *
 * Computes the hashes of all deterministically-reachable well-known orderings
 * and upserts them into the known_orderings table.
 *
 * Run once after applying migration 002.
 * Protected by the service-role key — do not expose publicly.
 *
 * Known orderings seeded:
 *   • New-deck order (factory order)
 *   • Perfect-riffle states 1–7 from new deck (cycle length = 8, state 8 = new deck)
 */

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

export const dynamic = 'force-dynamic'
import { newDeck, perfectRiffle, hashDeck, Card } from '@/lib/shuffle'

interface KnownOrdering {
  deck_hash: string
  name: string
  description: string
}

async function buildKnownOrderings(): Promise<KnownOrdering[]> {
  const orderings: KnownOrdering[] = []
  let deck: Card[] = newDeck()

  // State 0 — new deck / factory order
  orderings.push({
    deck_hash:   await hashDeck(deck),
    name:        'New deck order',
    description: 'Standard factory order: A–K of ♠, then ♥, ♦, ♣',
  })

  // States 1–7 — perfect riffle cycle from new deck
  // (State 8 wraps back to new deck; 2⁸ ≡ 1 mod 51)
  for (let i = 1; i <= 7; i++) {
    deck = perfectRiffle(deck)
    orderings.push({
      deck_hash:   await hashDeck(deck),
      name:        `Perfect riffle ×${i} from new deck`,
      description: `Deck state after ${i} perfect out-shuffle${i > 1 ? 's' : ''} applied to factory order`,
    })
  }

  return orderings
}

export async function POST(req: Request) {
  // Require the service-role key in the Authorization header
  const auth = req.headers.get('authorization') ?? ''
  if (auth !== `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase   = createServiceClient()
  const orderings  = await buildKnownOrderings()

  const { error } = await supabase
    .from('known_orderings')
    .upsert(orderings, { onConflict: 'deck_hash' })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({
    seeded: orderings.map(o => ({ name: o.name, hash: o.deck_hash.slice(0, 16) + '…' })),
  })
}
