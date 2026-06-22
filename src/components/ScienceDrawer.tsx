'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'

const sections = [
  {
    title: 'Shannon Entropy',
    highlight: '225.58 bits',
    body: `A perfectly random 52-card shuffle contains log₂(52!) ≈ 225.58 bits of entropy — more than enough to resist any brute-force search. A crypto key needs only 128–256 bits. Your deck shuffle is stronger.`,
  },
  {
    title: 'Birthday Paradox',
    highlight: '~10³⁴ shuffles',
    body: `Despite 52!'s enormity, the birthday paradox means you'd need roughly √(52!) ≈ 9×10³³ shuffles before a 50% chance of collision. At one shuffle per second, that's 10²⁶ years — longer than the age of the universe by many orders of magnitude.`,
  },
  {
    title: "Diaconis's 7-Shuffle Theorem",
    highlight: '7 riffles',
    body: `Persi Diaconis proved that exactly 7 riffle shuffles are required to achieve a statistically random ordering of a 52-card deck. Fewer and the deck retains detectable structure; more is redundant.`,
  },
  {
    title: 'Rising Sequences',
    highlight: '1 → 52',
    body: `How mixed is one specific deck? Count its rising sequences — runs of consecutively-valued cards still in ascending order. A fresh deck has 1, a truly random deck about 26, a perfectly reversed deck 52. Each riffle can at most double the count (Bayer & Diaconis, 1992), so an arrangement with r rising sequences took at least ⌈log₂ r⌉ riffles to reach. The disorder bar turns this into bits: 0 for a sorted deck, ~52 after one riffle, ~225 once it's indistinguishable from random — which is why a clever Perfect + Cut combo can climb even though neither move alone looks random.`,
  },
  {
    title: 'Quantum Resistance',
    highlight: 'SHA-256',
    body: `Even Grover's quantum search algorithm, the best known quantum attack on hash functions, would only halve the effective bit strength of SHA-256 to ~128 bits. Collision-finding for deck states remains computationally infeasible.`,
  },
  {
    title: 'Predictable Repeats',
    highlight: 'amber',
    body: `Some orderings are deterministic — anyone with the same starting point and method can reproduce them. A reset deck, a perfect out-shuffle, or a manually arranged Pickup 52 are all predictable. These are tracked separately as "predictable repeats" and never counted as true duplicates, because they prove nothing about the randomness of the shuffle space.`,
  },
  {
    title: 'True Duplicates',
    highlight: 'red — cosmically rare',
    body: `A true duplicate means two independently random shuffles produced the exact same 52-card ordering. The odds are roughly 1 in 8×10⁶⁷. If the red counter ever increments, either your RNG is broken — or you've witnessed something that should statistically never happen in the lifetime of the universe. Buy a boat.`,
  },
]

export default function ScienceDrawer() {
  const [open, setOpen] = useState(false)

  return (
    <div className="rounded-2xl border border-red-100 bg-white shadow-sm overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-5 py-4 text-sm font-medium text-gray-500 hover:text-red-600 transition-colors"
      >
        <span>The science behind this</span>
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {open && (
        <div className="px-5 pb-5 grid md:grid-cols-2 gap-5 border-t border-red-50 pt-5">
          {sections.map(s => (
            <div key={s.title}>
              <div className="flex items-baseline gap-2 mb-1">
                <h3 className="text-sm font-semibold text-gray-900">{s.title}</h3>
                <span className="text-xs font-mono text-red-500">{s.highlight}</span>
              </div>
              <p className="text-xs text-gray-500 leading-relaxed">{s.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
