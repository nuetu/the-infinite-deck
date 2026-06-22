'use client'

import { Layers } from 'lucide-react'

// Diaconis: ~7 riffle shuffles are needed to fully randomize a 52-card deck.
// This tracks "mixing depth" — genuine riffles accumulated since the last
// deterministic base — climbing 0 → 7 toward true randomness.
const TARGET = 7

export default function MixingTracker({ depth }: { depth: number }) {
  const clamped = Math.max(0, Math.min(depth, TARGET))
  const pct     = (clamped / TARGET) * 100
  const done    = clamped >= TARGET

  const footer = done
    ? 'fully randomized (Diaconis)'
    : clamped === 0
      ? 'unmixed — known order'
      : `${TARGET - clamped} more riffle${TARGET - clamped === 1 ? '' : 's'} for full randomness`

  return (
    <div className="rounded-2xl border border-red-100 bg-white shadow-sm px-5 py-4 space-y-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2 min-w-0">
          <Layers size={16} className="text-red-500 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="text-xs uppercase tracking-wider text-gray-400">
              Mixing depth
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-bold tabular-nums text-gray-900">{clamped}</span>
              <span className="text-xs text-gray-500">
                riffle{clamped === 1 ? '' : 's'} deep
              </span>
            </div>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[10px] text-gray-400">randomized at</div>
          <div className="text-sm font-mono text-gray-600">7 riffles</div>
        </div>
      </div>
      <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${done ? 'bg-emerald-500' : 'bg-red-500'}`}
          style={{ width: `${Math.max(pct, 4)}%` }}
        />
      </div>
      <div className="text-[10px] text-gray-400 text-right tabular-nums">
        {clamped} / 7 — {footer}
      </div>
    </div>
  )
}
