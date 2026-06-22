'use client'

import { X } from 'lucide-react'

interface PerfectRiffleModalProps {
  count: number
  onClose: () => void
}

export default function PerfectRiffleModal({ count, onClose }: PerfectRiffleModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-red-900/20 backdrop-blur-sm">
      <div className="relative max-w-md w-full rounded-2xl border border-red-200 bg-white p-8 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-red-600 transition-colors"
        >
          <X size={18} />
        </button>

        <div className="text-center space-y-4">
          <div className="text-4xl">♥ ♦</div>
          <h2 className="text-xl font-bold text-gray-900">Mathematical Restoration</h2>
          <p className="text-gray-600 text-sm leading-relaxed">
            The deck has returned to its original order after <strong className="text-red-600">{count} perfect riffles</strong>.
          </p>
          <div className="rounded-xl bg-red-50 p-4 text-left border border-red-100">
            <p className="text-xs text-gray-600 leading-relaxed">
              A perfect out-shuffle maps card at position <em>k</em> to position <em>2k mod 51</em>.
              Because 2⁸ ≡ 1 (mod 51), exactly <strong className="text-gray-900">8 perfect riffles</strong> form
              a cycle — the deck inevitably returns to new-deck order. This is a theorem in group theory,
              first proven by S. Brent Morris.
            </p>
          </div>
          <div className="font-mono text-xs text-gray-400">
            2¹=2 · 2²=4 · 2³=8 · 2⁴=16 · 2⁵=32 · 2⁶=13 · 2⁷=26 · 2⁸=<span className="text-red-500">1</span>
          </div>
        </div>
      </div>
    </div>
  )
}
