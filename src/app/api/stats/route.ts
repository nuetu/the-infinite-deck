import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
import { createServiceClient } from '@/lib/supabase'

export async function GET() {
  const supabase = createServiceClient()

  const { data, error } = await supabase
    .from('stats')
    .select('total, dupes, trivial_dupes')
    .eq('id', 1)
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const total         = Number(data.total)
  const dupes         = Number(data.dupes)
  const trivial_dupes = Number(data.trivial_dupes ?? 0)

  return NextResponse.json({
    total,
    unique:        total - dupes - trivial_dupes,
    dupes,
    trivial_dupes,
  })
}
