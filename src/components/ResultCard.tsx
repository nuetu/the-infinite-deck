'use client'

import { useMemo, useState } from 'react'
import { Card, ShuffleType, MAX_ENTROPY, findPatterns, NotablePattern, risingSequences, minRifflesToReach } from '@/lib/shuffle'
import { hashToName } from '@/lib/coiner'
import { ChevronDown, ChevronUp, CheckCircle, AlertCircle, Info, Sparkles, Copy, Check } from 'lucide-react'

interface ResultCardProps {
  isDuplicate:  boolean
  isTrivial:    boolean
  knownName:    string | null
  hash:         string
  disorderBits: number
  shuffleType:  ShuffleType
  shuffleDepth: number
  timestamp:    Date
  deck:         Card[]
}

// How much of 52! (≈2^225.6) is reachable after k natural riffles from a known base.
// Each riffle adds ~50 bits; exponent = log10(52!) - k*log10(2^50)
function shallowReachability(depth: number): string {
  const log10_52fact = 67.9
  const log10_per_riffle = 50 * Math.log10(2) // ≈ 15.05
  const exponent = Math.round(log10_52fact - depth * log10_per_riffle)
  if (exponent <= 0) return 'the full deck space'
  return `~1 in 10^${exponent} of all orderings`
}

function DisorderBar({ bits, rising, minRiffles }: { bits: number; rising: number; minRiffles: number }) {
  const pct   = Math.min((bits / MAX_ENTROPY) * 100, 100)
  const color = bits < 50 ? 'bg-red-500' : bits < 150 ? 'bg-amber-500' : 'bg-emerald-500'
  const caption = rising <= 1
    ? '1 rising sequence — fully sorted'
    : `${rising} rising sequences · reachable in ≥${minRiffles} riffle${minRiffles === 1 ? '' : 's'}`
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-gray-500">
        <span>~{bits.toFixed(1)} bits of disorder</span>
        <span>{MAX_ENTROPY} max</span>
      </div>
      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="text-[10px] text-gray-400">{caption}</div>
    </div>
  )
}

// ── Pattern panel ──────────────────────────────────────────────────────────────
function MiniCard({ card }: { card: Card }) {
  return (
    <div className={`inline-flex flex-col items-center justify-center w-7 h-9 rounded border bg-white text-[10px] font-semibold leading-none shrink-0 ${
      card.red ? 'text-red-600 border-red-200' : 'text-gray-800 border-gray-200'
    }`}>
      <span>{card.value}</span>
      <span className="text-xs leading-none mt-0.5">{card.suit}</span>
    </div>
  )
}

function CardStrip({ deck, start, length, max = 13 }: { deck: Card[]; start: number; length: number; max?: number }) {
  const shown = deck.slice(start, start + Math.min(length, max))
  const extra = length - shown.length
  return (
    <div className="flex gap-1 flex-wrap">
      {shown.map((c, i) => <MiniCard key={i} card={c} />)}
      {extra > 0 && (
        <div className="inline-flex items-center justify-center w-7 h-9 rounded border border-gray-100 bg-gray-50 text-[10px] text-gray-400 shrink-0">
          +{extra}
        </div>
      )}
    </div>
  )
}

function NotableRow({ pattern, deck }: { pattern: NotablePattern; deck: Card[] }) {
  return (
    <div className="rounded-lg border border-red-200 bg-white p-3 space-y-2 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <Sparkles size={14} className="text-red-500 shrink-0" />
          <div className="text-sm font-semibold text-red-700">{pattern.name}</div>
        </div>
        <div className="text-[10px] text-gray-400 font-mono shrink-0 mt-0.5">{pattern.rarity}</div>
      </div>
      <CardStrip deck={deck} start={pattern.start} length={pattern.length} />
      <div className="text-[10px] text-gray-500">
        {pattern.blurb} · positions {pattern.start + 1}–{pattern.start + pattern.length}
      </div>
    </div>
  )
}

function RunRow({ label, length, deck, start, end }: { label: string; length: number; deck: Card[]; start: number; end: number }) {
  return (
    <div className="flex items-start gap-3 py-2 border-b border-red-50 last:border-b-0">
      <div className="flex-1 min-w-0">
        <div className="text-xs font-medium text-gray-700">{label}</div>
        <div className="text-[10px] text-gray-400">{length} cards · pos {start + 1}–{end + 1}</div>
      </div>
      <CardStrip deck={deck} start={start} length={length} max={8} />
    </div>
  )
}

function PatternsPanel({ deck }: { deck: Card[] }) {
  const patterns = useMemo(() => findPatterns(deck), [deck])
  const { longestSortedRun: sr, longestSuitRun: su, longestColorRun: co, notable } = patterns

  const sortedVisible = sr.length >= 3
  const suitVisible   = su.length >= 4
  const colorVisible  = co.length >= 5
  if (!sortedVisible && !suitVisible && !colorVisible && notable.length === 0) return null

  return (
    <div className="space-y-3">
      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
        Patterns in this deck
      </div>
      {notable.length > 0 && (
        <div className="space-y-2">
          {notable.map((p, i) => <NotableRow key={i} pattern={p} deck={deck} />)}
        </div>
      )}
      {(sortedVisible || suitVisible || colorVisible) && (
        <div className="bg-white border border-red-100 rounded-lg px-3 shadow-sm">
          {sortedVisible && (
            <RunRow
              label={`Longest sorted run · ${sr.ascending ? 'ascending' : 'descending'}`}
              length={sr.length} deck={deck} start={sr.start} end={sr.end}
            />
          )}
          {suitVisible && (
            <RunRow
              label={`Longest same-suit run · ${su.suit}`}
              length={su.length} deck={deck} start={su.start} end={su.end}
            />
          )}
          {colorVisible && (
            <RunRow
              label={`Longest color streak · ${co.red ? 'red' : 'black'}`}
              length={co.length} deck={deck} start={co.start} end={co.end}
            />
          )}
        </div>
      )}
    </div>
  )
}

function FullDeckView({ deck }: { deck: Card[] }) {
  const original = ['♠','♥','♦','♣'].flatMap(suit =>
    ['A','2','3','4','5','6','7','8','9','10','J','Q','K'].map(v => `${v}${suit}`)
  )
  return (
    <div className="mt-4 pt-4 border-t border-gray-100">
      <div className="grid gap-0.5" style={{ gridTemplateColumns: 'repeat(13, minmax(0, 1fr))' }}>
        {deck.map((card, pos) => {
          const inPlace = original[pos] === `${card.value}${card.suit}`
          return (
            <div key={pos} className={`rounded p-0.5 text-center ${inPlace ? 'bg-red-50' : ''}`}>
              <div className={`text-xs font-medium ${card.red ? 'text-red-600' : 'text-gray-800'}`}>{card.value}</div>
              <div className={`text-xs ${card.red ? 'text-red-600' : 'text-gray-800'}`}>{card.suit}</div>
              <div className="text-[9px] text-gray-400">{pos + 1}</div>
            </div>
          )
        })}
      </div>
      <p className="mt-2 text-xs text-gray-400">Red-tinted = in new-deck position</p>
    </div>
  )
}

// ── status variants ────────────────────────────────────────────────────────────
function statusConfig(isDuplicate: boolean, isTrivial: boolean) {
  if (!isDuplicate && !isTrivial) return {
    border: 'border-emerald-200', bg: 'bg-emerald-50',
    iconColor: 'text-emerald-600', textColor: 'text-emerald-700',
    icon: CheckCircle,
    headline: 'Never seen before',
  }
  if (!isDuplicate && isTrivial) return {
    border: 'border-amber-200', bg: 'bg-amber-50',
    iconColor: 'text-amber-500', textColor: 'text-amber-700',
    icon: Info,
    headline: 'Known ordering',
  }
  if (isDuplicate && isTrivial) return {
    border: 'border-amber-300', bg: 'bg-amber-50',
    iconColor: 'text-amber-500', textColor: 'text-amber-700',
    icon: AlertCircle,
    headline: 'Predictable repeat',
  }
  // isDuplicate && !isTrivial — the extraordinary case
  return {
    border: 'border-red-400', bg: 'bg-red-50',
    iconColor: 'text-red-600', textColor: 'text-red-700',
    icon: AlertCircle,
    headline: '⚡ Extraordinary duplicate',
  }
}

export default function ResultCard({
  isDuplicate, isTrivial, knownName, hash, disorderBits, shuffleType, shuffleDepth, timestamp, deck,
}: ResultCardProps) {
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied]     = useState(false)
  const cfg        = statusConfig(isDuplicate, isTrivial)
  const Icon       = cfg.icon
  const name       = useMemo(() => hashToName(hash), [hash])
  const rising     = useMemo(() => risingSequences(deck), [deck])
  const minRiffles = useMemo(() => minRifflesToReach(deck), [deck])

  const isShallowRiffle = isDuplicate && isTrivial && shuffleType === 'naturalRiffle' && shuffleDepth < 7

  const subtext = knownName
    ? `This is: ${knownName}`
    : isShallowRiffle
      ? `Only ${shuffleDepth} riffle${shuffleDepth === 1 ? '' : 's'} from a known deck — expected at this depth. ${shallowReachability(shuffleDepth)} (Diaconis: 7 riffles for true randomness)`
      : isTrivial
        ? 'This ordering is deterministic — anyone can reproduce it'
        : isDuplicate
          ? 'A genuine random collision. Statistically, this should not exist.'
          : null

  function copyName() {
    navigator.clipboard.writeText(`${name} · ${hash.slice(0, 12)}…`).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }).catch(() => {})
  }

  return (
    <div className={`rounded-2xl border p-5 space-y-4 shadow-sm ${cfg.border} ${cfg.bg}`}>
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-gray-100">
        <div className="min-w-0 flex-1">
          <div className="text-[10px] uppercase tracking-wider text-gray-400 mb-0.5">
            This shuffle is known as
          </div>
          <div className={`font-mono text-base sm:text-lg font-semibold truncate ${cfg.textColor}`}>
            {name}
          </div>
        </div>
        <button
          onClick={copyName}
          className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border transition-colors shrink-0 ${
            copied
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-red-100 bg-white text-gray-500 hover:text-red-600 hover:border-red-200'
          }`}
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      <div className="flex items-start gap-3">
        <Icon className={`${cfg.iconColor} shrink-0 mt-0.5`} size={22} />
        <div className="flex-1 min-w-0">
          <div className={`text-base font-bold ${cfg.textColor}`}>{cfg.headline}</div>
          {subtext && <div className="text-xs text-gray-500 mt-0.5">{subtext}</div>}
          <div className="text-xs text-gray-400 mt-0.5">
            {shuffleType} · {timestamp.toLocaleTimeString()}
          </div>
        </div>
      </div>

      <DisorderBar bits={disorderBits} rising={rising} minRiffles={minRiffles} />

      <div>
        <div className="text-xs text-gray-400 mb-1">SHA-256</div>
        <div className="font-mono text-xs text-gray-600 break-all">{hash}</div>
      </div>

      <PatternsPanel deck={deck} />

      <button
        onClick={() => setExpanded(e => !e)}
        className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-red-600 transition-colors"
      >
        {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        {expanded ? 'Hide full deck' : 'View full deck'}
      </button>

      {expanded && <FullDeckView deck={deck} />}
    </div>
  )
}
