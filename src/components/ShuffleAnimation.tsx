'use client'

import { useRef, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Card, ShuffleType } from '@/lib/shuffle'

// ── card geometry ──────────────────────────────────────────────
const N  = 8      // number of actor cards
const CW = 44     // card width  (px)
const CH = 60     // card height (px)
const CG = 8      // gap         (px)

const TOTAL_W = N * CW + (N - 1) * CG   // 408 px

// Card-centre x-offsets from the container centre (so x=0 is centred)
const CX = Array.from({ length: N }, (_, i) =>
  i * (CW + CG) + CW / 2 - TOTAL_W / 2
)

// ── types ──────────────────────────────────────────────────────
type Pos = { x: number; y: number; rotate: number }

// ── phase builder (called once per animation via useRef) ───────
const rn = (n: number) => (Math.random() - 0.5) * 2 * n

function buildPhases(method: ShuffleType): Pos[][] {
  const base: Pos[] = CX.map(x => ({ x, y: 0, rotate: 0 }))

  switch (method) {
    case 'cryptoRandom': {
      const s1 = CX.map(x => ({ x: x + rn(90), y: rn(48), rotate: rn(52) }))
      const s2 = CX.map(x => ({ x: x + rn(70), y: rn(38), rotate: rn(40) }))
      return [base, s1, s2, base]
    }

    case 'perfectRiffle': {
      const split     = CX.map((x, i) => ({ x: x + (i < 4 ? -88 : 88), y: 0, rotate: 0 }))
      const interleave = CX.map((_, i) => ({
        x: CX[i < 4 ? i * 2 : (i - 4) * 2 + 1],
        y: 0, rotate: 0,
      }))
      return [base, split, interleave, base]
    }

    case 'naturalRiffle': {
      const sp = 3   // slightly off-centre split
      const split     = CX.map((x, i) => ({ x: x + (i < sp ? -78 : 82), y: rn(9), rotate: rn(7) }))
      const interleave = CX.map(x => ({ x: x + rn(9), y: rn(7), rotate: rn(6) }))
      return [base, split, interleave, base]
    }

    case 'overhand': {
      // first 3 cards slide right and back (as a packet taken from the top)
      const p1 = CX.map((x, i) => ({
        x: i < 3 ? CX[i + 5] : x,
        y: i < 3 ? -16 : 0,
        rotate: i < 3 ? rn(6) : 0,
      }))
      // next 3 follow behind them
      const p2 = CX.map((x, i) => ({
        x: i < 3 ? CX[i + 5] : i < 6 ? CX[i - 3] : x,
        y: i < 3 ? -24 : i < 6 ? -12 : 0,
        rotate: i < 6 ? rn(6) : 0,
      }))
      return [base, p1, p2, base]
    }

    case 'cut': {
      const split = CX.map((x, i) => ({
        x: x + (i < 4 ? -38 : 38),
        y: i < 4 ? -20 : 20,
        rotate: 0,
      }))
      const swap = CX.map((_, i) => ({ x: CX[i < 4 ? i + 4 : i - 4], y: 0, rotate: 0 }))
      return [base, split, swap, base]
    }

    default:
      return [base]
  }
}

// Phase timestamps [ms] for each method — index = phase number
const TIMING: Record<string, number[]> = {
  cryptoRandom:  [0,  60, 400, 740, 1060],
  perfectRiffle: [0,  60, 440, 860, 1200],
  naturalRiffle: [0,  60, 430, 830, 1160],
  overhand:      [0,  60, 390, 720, 1020],
  cut:           [0,  60, 340, 690,  990],
}

/** Minimum ms the animation plays — caller must wait at least this long. */
export function animDuration(method: ShuffleType): number {
  const t = TIMING[method] ?? [0, 0]
  return t[t.length - 1] + 250   // last phase + spring settle
}

const LABELS: Record<string, string> = {
  cryptoRandom:  'Cryptographic randomisation…',
  perfectRiffle: 'Perfect riffle…',
  naturalRiffle: 'Natural riffle…',
  overhand:      'Overhand shuffle…',
  cut:           'Cutting the deck…',
}

// ── mini card ─────────────────────────────────────────────────
function AnimCard({ card }: { card: Card }) {
  return (
    <div className={`w-full h-full rounded-lg border bg-white shadow-lg flex flex-col p-1.5 select-none
      ${card.red ? 'border-red-200' : 'border-gray-200'}`}>
      <span className={`text-xs font-bold leading-none ${card.red ? 'text-red-600' : 'text-gray-900'}`}>
        {card.value}
      </span>
      <span className={`text-sm mt-0.5 leading-none ${card.red ? 'text-red-600' : 'text-gray-900'}`}>
        {card.suit}
      </span>
    </div>
  )
}

// ── main component ────────────────────────────────────────────
export default function ShuffleAnimation({ method, deck }: { method: ShuffleType; deck: Card[] }) {
  const cards  = deck.slice(0, N)
  const phases = useRef(buildPhases(method)).current
  const timing = TIMING[method] ?? [0]

  const [phase, setPhase] = useState(0)

  useEffect(() => {
    const timers = timing.slice(1).map((t, i) =>
      setTimeout(() => setPhase(i + 1), t)
    )
    return () => timers.forEach(clearTimeout)
  }, [])  // eslint-disable-line react-hooks/exhaustive-deps

  const currentPos = phases[Math.min(phase, phases.length - 1)]

  return (
    <div className="flex flex-col items-center gap-4 py-4 select-none">
      {/* Animation stage */}
      <div className="relative w-full overflow-visible" style={{ height: CH + 100 }}>
        {cards.map((card, i) => {
          const p = currentPos[i] ?? { x: CX[i], y: 0, rotate: 0 }
          return (
            <motion.div
              key={i}
              className="absolute"
              style={{
                width:      CW,
                height:     CH,
                left:       '50%',
                top:        '50%',
                marginLeft: -CW / 2,
                marginTop:  -CH / 2,
              }}
              animate={{ x: p.x, y: p.y, rotate: p.rotate }}
              transition={{ type: 'spring', stiffness: 240, damping: 24 }}
            >
              <AnimCard card={card} />
            </motion.div>
          )
        })}
      </div>

      {/* Label */}
      <p className="text-xs text-gray-400 animate-pulse tracking-wide">
        {LABELS[method] ?? 'Shuffling…'}
      </p>
    </div>
  )
}
