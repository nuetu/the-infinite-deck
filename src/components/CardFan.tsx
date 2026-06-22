'use client'

import { useState } from 'react'
import { Card } from '@/lib/shuffle'
import { motion } from 'framer-motion'
import { LayoutGrid, Layers } from 'lucide-react'

interface CardFanProps {
  deck: Card[]
}

const ANGLES    = [-28, -18, -9, 0, 9, 18, 28, 37]
const X_OFFSETS = ANGLES.map((_, i) => (i - 3.5) * 18 - 28)

const NEW_DECK_KEYS = ['♠','♥','♦','♣'].flatMap(suit =>
  ['A','2','3','4','5','6','7','8','9','10','J','Q','K'].map(v => `${v}${suit}`)
)

const GRID_ROWS = [6, 7, 6, 7, 6, 7, 6, 7]

function FanCard({ card }: { card: Card }) {
  return (
    <div className="w-14 h-20 rounded-lg border border-red-100 bg-white shadow-md p-1.5 select-none flex flex-col gap-0.5">
      <span className={`text-sm font-bold leading-none ${card.red ? 'text-red-600' : 'text-gray-900'}`}>
        {card.value}
      </span>
      <span className={`text-base leading-none ${card.red ? 'text-red-600' : 'text-gray-900'}`}>
        {card.suit}
      </span>
    </div>
  )
}

function GridCard({ card, position }: { card: Card; position: number }) {
  const inPlace = NEW_DECK_KEYS[position] === `${card.value}${card.suit}`
  return (
    <div className={`w-16 h-[88px] rounded-lg border flex flex-col p-1.5 select-none shadow-sm ${
      inPlace ? 'border-red-200 bg-red-50' : 'border-gray-100 bg-white'
    }`}>
      <span className={`text-xs font-bold leading-none ${card.red ? 'text-red-600' : 'text-gray-800'}`}>
        {card.value}
      </span>
      <span className={`text-sm leading-none mt-0.5 ${card.red ? 'text-red-600' : 'text-gray-800'}`}>
        {card.suit}
      </span>
      <span className="text-[9px] text-gray-300 mt-auto">{position + 1}</span>
    </div>
  )
}

export default function CardFan({ deck }: CardFanProps) {
  const [view, setView] = useState<'fan' | 'grid'>('fan')
  const shown = deck.slice(0, 7)
  const rest  = deck.length - 7

  const rows: { card: Card; pos: number }[][] = []
  let pos = 0
  for (const count of GRID_ROWS) {
    rows.push(deck.slice(pos, pos + count).map((card, i) => ({ card, pos: pos + i })))
    pos += count
  }

  return (
    <div className="space-y-3">
      {/* View toggle */}
      <div className="flex justify-center">
        <div className="flex gap-1 bg-white border border-red-100 rounded-lg p-1 shadow-sm">
          <button
            onClick={() => setView('fan')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              view === 'fan' ? 'bg-red-600 text-white shadow-sm' : 'text-gray-500 hover:text-red-600'
            }`}
          >
            <Layers size={12} /> Fan
          </button>
          <button
            onClick={() => setView('grid')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              view === 'grid' ? 'bg-red-600 text-white shadow-sm' : 'text-gray-500 hover:text-red-600'
            }`}
          >
            <LayoutGrid size={12} /> All 52
          </button>
        </div>
      </div>

      {view === 'fan' ? (
        <div className="relative h-52 flex items-end justify-center pb-4 overflow-x-hidden">
          <div className="relative w-72 h-40">
            {shown.map((card, i) => (
              <motion.div
                key={`${card.value}${card.suit}`}
                className="absolute left-1/2 bottom-0"
                style={{ transformOrigin: '50% 130%', zIndex: i }}
                animate={{ x: X_OFFSETS[i], rotate: ANGLES[i] }}
                transition={{ type: 'spring', stiffness: 180, damping: 18 }}
              >
                <FanCard card={card} />
              </motion.div>
            ))}
            {rest > 0 && (
              <motion.div
                className="absolute left-1/2 bottom-0"
                style={{ transformOrigin: '50% 130%', zIndex: 7 }}
                animate={{ x: X_OFFSETS[7], rotate: ANGLES[7] }}
                transition={{ type: 'spring', stiffness: 180, damping: 18 }}
              >
                <div className="w-14 h-20 rounded-lg border border-red-200 bg-red-50 shadow-sm flex items-center justify-center select-none">
                  <span className="text-sm font-semibold text-red-400">+{rest}</span>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-red-100 rounded-2xl p-4 shadow-sm space-y-1.5">
          {rows.map((row, ri) => (
            <div key={ri} className="flex gap-1.5 justify-center">
              {row.map(({ card, pos }) => (
                <GridCard key={pos} card={card} position={pos} />
              ))}
            </div>
          ))}
          <p className="text-center text-[10px] text-gray-300 pt-1">
            Red-tinted = in new-deck position · number = position
          </p>
        </div>
      )}
    </div>
  )
}
