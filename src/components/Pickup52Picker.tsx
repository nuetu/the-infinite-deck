'use client'

import { useState } from 'react'
import { Card } from '@/lib/shuffle'
import { RotateCcw, Undo2, Check } from 'lucide-react'

interface Props {
  deck: Card[]                     // current deck order to pick from
  onComplete: (ordered: Card[]) => void
  onCancel: () => void
}

const ROWS = [6, 7, 6, 7, 6, 7, 6, 7]

function CardBack() {
  return (
    <div className="w-full h-full rounded-lg bg-red-600 border border-red-700 shadow-md flex items-center justify-center select-none overflow-hidden">
      {/* Simple diamond-lattice back pattern */}
      <div className="grid grid-cols-3 gap-0.5 opacity-30 scale-90">
        {Array(9).fill(0).map((_, i) => (
          <span key={i} className="text-white text-[8px] leading-none">♦</span>
        ))}
      </div>
    </div>
  )
}

function FaceCard({ card, order, onClick, disabled }:
  { card: Card; order: number | null; onClick: () => void; disabled: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`relative w-full rounded-lg border shadow-sm flex flex-col p-1 select-none transition-all
        ${order !== null
          ? 'border-red-400 bg-red-50 ring-2 ring-red-300'
          : 'border-gray-100 bg-white hover:border-red-200 hover:bg-red-50 active:scale-95'}
        ${disabled && order === null ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}
      `}
      style={{ height: 72 }}
    >
      <span className={`text-xs font-bold leading-none ${card.red ? 'text-red-600' : 'text-gray-900'}`}>
        {card.value}
      </span>
      <span className={`text-sm leading-none mt-0.5 ${card.red ? 'text-red-600' : 'text-gray-900'}`}>
        {card.suit}
      </span>
      {order !== null && (
        <span className="absolute bottom-0.5 right-1 text-[10px] font-bold text-red-600">
          #{order}
        </span>
      )}
    </button>
  )
}

function BackCard({ picked, order, onClick }:
  { picked: boolean; order: number | null; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      disabled={picked}
      className={`relative w-full rounded-lg overflow-hidden shadow-sm transition-all active:scale-95
        ${picked ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer hover:scale-105 hover:shadow-md'}
      `}
      style={{ height: 72 }}
    >
      <CardBack />
      {order !== null && (
        <span className="absolute inset-0 flex items-center justify-center text-white text-sm font-bold">
          #{order}
        </span>
      )}
    </button>
  )
}

export default function Pickup52Picker({ deck, onComplete, onCancel }: Props) {
  const [faceUp, setFaceUp]     = useState(true)
  const [picks, setPicks]       = useState<number[]>([])   // deck indices in pick order

  const pickSet = new Set(picks)
  const done    = picks.length === 52

  // Build rows
  const rows: { card: Card; idx: number }[][] = []
  let pos = 0
  for (const count of ROWS) {
    rows.push(deck.slice(pos, pos + count).map((card, i) => ({ card, idx: pos + i })))
    pos += count
  }

  function handlePick(idx: number) {
    if (pickSet.has(idx)) return
    setPicks(prev => [...prev, idx])
  }

  function handleUndo() {
    setPicks(prev => prev.slice(0, -1))
  }

  function handleConfirm() {
    const ordered = picks.map(i => deck[i])
    onComplete(ordered)
  }

  const pct = (picks.length / 52) * 100

  return (
    <div className="bg-white border border-red-100 rounded-2xl shadow-sm overflow-hidden">

      {/* Header */}
      <div className="px-4 py-3 border-b border-red-50 flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 text-sm">Pickup 52</p>
          <p className="text-xs text-gray-400">
            {faceUp
              ? 'Click cards in the order you want them in the deck.'
              : 'Cards are face-down. Click to pick up one at a time.'}
          </p>
        </div>

        {/* Face up / down toggle */}
        <div className="flex gap-1 bg-gray-50 border border-gray-200 rounded-lg p-0.5 shrink-0">
          <button
            onClick={() => { setFaceUp(true); setPicks([]) }}
            className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
              faceUp ? 'bg-red-600 text-white shadow-sm' : 'text-gray-500 hover:text-red-600'
            }`}
          >
            ♥ Face up
          </button>
          <button
            onClick={() => { setFaceUp(false); setPicks([]) }}
            className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
              !faceUp ? 'bg-red-600 text-white shadow-sm' : 'text-gray-500 hover:text-red-600'
            }`}
          >
            ♠ Face down
          </button>
        </div>

        <button
          onClick={onCancel}
          className="text-xs text-gray-400 hover:text-red-500 transition-colors shrink-0"
        >
          Cancel
        </button>
      </div>

      {/* Progress bar */}
      <div className="px-4 pt-3 pb-1">
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>{picks.length} / 52 picked</span>
          {picks.length > 0 && !done && (
            <button
              onClick={handleUndo}
              className="flex items-center gap-1 text-red-400 hover:text-red-600 transition-colors"
            >
              <Undo2 size={11} /> Undo last
            </button>
          )}
        </div>
        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-red-500 rounded-full transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Card grid */}
      <div className="px-3 py-3 space-y-1.5">
        {rows.map((row, ri) => (
          <div key={ri} className="flex gap-1.5 justify-center">
            {row.map(({ card, idx }) => {
              const order = picks.indexOf(idx)
              return faceUp ? (
                <div key={idx} className="flex-1 max-w-[60px]">
                  <FaceCard
                    card={card}
                    order={order >= 0 ? order + 1 : null}
                    onClick={() => handlePick(idx)}
                    disabled={done && order < 0}
                  />
                </div>
              ) : (
                <div key={idx} className="flex-1 max-w-[60px]">
                  <BackCard
                    picked={pickSet.has(idx)}
                    order={order >= 0 ? order + 1 : null}
                    onClick={() => handlePick(idx)}
                  />
                </div>
              )
            })}
          </div>
        ))}
      </div>

      {/* Footer actions */}
      <div className="px-4 py-3 border-t border-red-50 flex items-center justify-between gap-3">
        <button
          onClick={() => setPicks([])}
          disabled={picks.length === 0}
          className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-red-500 transition-colors disabled:opacity-40"
        >
          <RotateCcw size={12} /> Reset picks
        </button>

        <button
          onClick={handleConfirm}
          disabled={!done}
          className={`flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold transition-all shadow-sm
            ${done
              ? 'bg-red-600 text-white hover:bg-red-500'
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
        >
          <Check size={15} />
          {done ? 'Lock in order' : `${52 - picks.length} cards left`}
        </button>
      </div>
    </div>
  )
}
