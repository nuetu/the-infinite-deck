'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { MAX_ENTROPY } from '@/lib/shuffle'
import { hashToName } from '@/lib/coiner'

interface HistoryRow {
  id: number
  shuffled_at: string
  shuffle_type: string
  deck_hash: string
  entropy_bits: number
  is_duplicate: boolean
}

function EntropyMini({ bits }: { bits: number }) {
  const pct = Math.min((bits / MAX_ENTROPY) * 100, 100)
  const color = bits < 50 ? 'bg-red-500' : bits < 150 ? 'bg-amber-500' : 'bg-emerald-500'
  return (
    <div className="w-16 h-1.5 rounded-full bg-gray-100 overflow-hidden">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  )
}

export default function HistoryFeed() {
  const [rows, setRows] = useState<HistoryRow[]>([])
  const [live, setLive] = useState(false)

  useEffect(() => {
    fetch('/api/history?limit=20')
      .then(r => r.json())
      .then(setRows)
      .catch(() => {})

    const channel = supabase
      .channel('shuffles-feed')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'shuffles' }, () => {
        // Re-fetch rather than parsing the realtime payload — deck_hash is not reliably
        // populated in postgres_changes events when RLS is enabled on the table.
        fetch('/api/history?limit=20')
          .then(r => r.json())
          .then(setRows)
          .catch(() => {})
      })
      .subscribe(status => {
        setLive(status === 'SUBSCRIBED')
      })

    return () => { supabase.removeChannel(channel) }
  }, [])

  return (
    <div className="rounded-2xl border border-red-100 bg-white shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3 border-b border-red-50">
        <h2 className="font-semibold text-gray-900 text-sm">Global history</h2>
        <div className="flex items-center gap-1.5 text-xs text-gray-400">
          <span className={`w-2 h-2 rounded-full ${live ? 'bg-emerald-500 animate-pulse' : 'bg-gray-300'}`} />
          {live ? 'Live' : 'Connecting…'}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="px-5 py-8 text-center text-gray-400 text-sm">No shuffles yet. Be the first.</div>
      ) : (
        <div className="divide-y divide-red-50">
          {rows.map(row => (
            <div key={row.id} className="flex items-center gap-3 px-5 py-2.5 text-xs hover:bg-red-50 transition-colors">
              <span className="text-gray-400 w-16 shrink-0 tabular-nums">
                {new Date(row.shuffled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
              <span className="text-gray-700 w-20 shrink-0 capitalize truncate">{row.shuffle_type}</span>
              <EntropyMini bits={row.entropy_bits} />
              <span
                className="font-mono text-gray-700 flex-1 truncate"
                title={row.deck_hash}
              >
                {hashToName(row.deck_hash)}
              </span>
              <span className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-medium ${
                row.is_duplicate ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-700'
              }`}>
                {row.is_duplicate ? 'dupe' : 'unique'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
