'use client'

import { Target } from 'lucide-react'

// Perfect riffles form an 8-cycle: 8 consecutive perfect riffles from any
// random base always return the deck to that base state. Positions 1–7 are
// new deterministic states; position 8 is the original random state again.
export default function HuntTracker({ count }: { count: number }) {
  const pos   = count > 0 ? ((count - 1) % 8) + 1 : 0
  const cycle = count > 0 ? Math.floor((count - 1) / 8) + 1 : 1
  const pct   = (pos / 8) * 100

  const footer = pos === 8
    ? 'deck is back to its original order!'
    : `${8 - pos} more to complete cycle`

  return (
    <div className="rounded-2xl border border-red-100 bg-white shadow-sm px-5 py-4 space-y-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2 min-w-0">
          <Target size={16} className="text-red-500 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="text-xs uppercase tracking-wider text-gray-400">
              Perfect shuffle cycle{cycle > 1 ? ` ${cycle}` : ''}
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-bold tabular-nums text-gray-900">{pos}</span>
              <span className="text-xs text-gray-500">
                perfect riffle{pos === 1 ? '' : 's'} in a row
              </span>
            </div>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[10px] text-gray-400">cycle resets at</div>
          <div className="text-sm font-mono text-gray-600">8 shuffles</div>
        </div>
      </div>
      <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
        <div
          className="h-full rounded-full bg-red-500 transition-all duration-700"
          style={{ width: `${Math.max(pct, 4)}%` }}
        />
      </div>
      <div className="text-[10px] text-gray-400 text-right tabular-nums">
        {pos} / 8 — {footer}
      </div>
    </div>
  )
}
