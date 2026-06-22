'use client'

import { ShuffleType, SHUFFLE_DESCRIPTIONS } from '@/lib/shuffle'
import {
  Shuffle, Layers, Waves, Hand, Scissors, Dices,
  Play, Square, RotateCcw,
} from 'lucide-react'

const METHODS: { type: ShuffleType; label: string; icon: React.ReactNode }[] = [
  { type: 'cryptoRandom',  label: 'Crypto',   icon: <Shuffle size={14} /> },
  { type: 'perfectRiffle', label: 'Perfect',  icon: <Layers  size={14} /> },
  { type: 'naturalRiffle', label: 'Natural',  icon: <Waves   size={14} /> },
  { type: 'overhand',      label: 'Overhand', icon: <Hand    size={14} /> },
  { type: 'cut',           label: 'Cut',      icon: <Scissors size={14} /> },
  { type: 'pickup52',      label: 'Pickup52', icon: <Dices   size={14} /> },
]

interface ShuffleControlsProps {
  selected: ShuffleType
  onSelect: (t: ShuffleType) => void
  onShuffle: () => void
  onReset: () => void
  auto: boolean
  onToggleAuto: () => void
  isShuffling: boolean
  variant?: 'inline' | 'sidebar'
}

export default function ShuffleControls({
  selected, onSelect, onShuffle, onReset, auto, onToggleAuto, isShuffling,
  variant = 'inline',
}: ShuffleControlsProps) {

  if (variant === 'sidebar') {
    return (
      <div className="space-y-1.5">
        {/* Method list */}
        <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 px-2 pb-1">Method</p>
        {METHODS.map(({ type, label, icon }) => (
          <button
            key={type}
            onClick={() => onSelect(type)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left ${
              selected === type
                ? 'bg-red-600 text-white shadow-sm'
                : 'text-gray-600 hover:bg-red-50 hover:text-red-700'
            }`}
          >
            {icon}
            {label}
          </button>
        ))}

        {/* Description */}
        <p className="text-xs text-gray-400 px-2 pt-1 leading-relaxed">
          {SHUFFLE_DESCRIPTIONS[selected]}
        </p>

        {/* Divider */}
        <div className="border-t border-red-100 my-3" />

        {/* Actions */}
        <button
          onClick={onShuffle}
          disabled={isShuffling}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-sm transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Shuffle size={15} />
          Shuffle
        </button>

        <button
          onClick={onToggleAuto}
          className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-medium transition-all ${
            auto
              ? 'border-red-400 text-red-600 bg-red-50 hover:bg-red-100'
              : 'border-gray-200 text-gray-500 hover:text-red-600 hover:border-red-200'
          }`}
        >
          {auto ? <Square size={13} /> : <Play size={13} />}
          {auto ? 'Stop Auto' : 'Auto shuffle'}
        </button>

        <button
          onClick={onReset}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-sm text-gray-400 hover:text-red-600 transition-colors"
        >
          <RotateCcw size={13} />
          Reset deck
        </button>
      </div>
    )
  }

  // ── Inline (mobile) variant ──
  return (
    <div className="space-y-4">
      {/* Scrollable pill row */}
      <div className="flex gap-1 overflow-x-auto pb-1 bg-white p-1 rounded-xl border border-red-100 shadow-sm">
        {METHODS.map(({ type, label, icon }) => (
          <button
            key={type}
            onClick={() => onSelect(type)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all flex-shrink-0 ${
              selected === type
                ? 'bg-red-600 text-white shadow'
                : 'text-gray-500 hover:text-red-700 hover:bg-red-50'
            }`}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>

      <p className="text-sm text-gray-500">{SHUFFLE_DESCRIPTIONS[selected]}</p>

      <div className="flex gap-3 flex-wrap">
        <button
          onClick={onShuffle}
          disabled={isShuffling}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Shuffle size={16} />
          Shuffle
        </button>

        <button
          onClick={onToggleAuto}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border font-medium transition-all ${
            auto
              ? 'border-red-400 text-red-600 bg-red-50 hover:bg-red-100'
              : 'border-gray-300 text-gray-500 hover:text-red-600 hover:border-red-300'
          }`}
        >
          {auto ? <Square size={14} /> : <Play size={14} />}
          {auto ? 'Stop Auto' : 'Auto'}
        </button>

        <button
          onClick={onReset}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 text-gray-500 hover:text-red-600 hover:border-red-300 font-medium transition-all"
        >
          <RotateCcw size={14} />
          Reset deck
        </button>
      </div>
    </div>
  )
}
