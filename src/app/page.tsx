'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import {
  newDeck, SHUFFLE_METHODS, estimateDisorderBits, hashDeck, serializeDeck,
  Card, ShuffleType, findPatterns, NotableKind,
} from '@/lib/shuffle'
import { supabase } from '@/lib/supabase'
import { motion, AnimatePresence } from 'framer-motion'
import StatsBar from '@/components/StatsBar'
import HuntTracker from '@/components/HuntTracker'
import MixingTracker from '@/components/MixingTracker'
import CardFan from '@/components/CardFan'
import ShuffleControls from '@/components/ShuffleControls'
import ResultCard from '@/components/ResultCard'
import HistoryFeed from '@/components/HistoryFeed'
import ScienceDrawer from '@/components/ScienceDrawer'
import PerfectRiffleModal from '@/components/PerfectRiffleModal'
import ShuffleAnimation, { animDuration } from '@/components/ShuffleAnimation'
import Pickup52Picker from '@/components/Pickup52Picker'

async function celebrateNotable(kind: NotableKind) {
  const confetti = (await import('canvas-confetti')).default
  switch (kind) {
    case 'suitBlock':
    case 'colorHalf': {
      const end = Date.now() + 2000
      const tick = () => {
        confetti({ particleCount: 6, angle: 60,  spread: 55, origin: { x: 0, y: 0.7 }, colors: ['#fbbf24','#facc15','#dc2626','#fef3c7'] })
        confetti({ particleCount: 6, angle: 120, spread: 55, origin: { x: 1, y: 0.7 }, colors: ['#fbbf24','#facc15','#dc2626','#fef3c7'] })
        if (Date.now() < end) requestAnimationFrame(tick)
      }
      tick()
      return
    }
    case 'royalFlush': {
      const end = Date.now() + 1500
      const tick = () => {
        confetti({
          particleCount: 5, startVelocity: 25, spread: 180, ticks: 200, gravity: 1.2,
          origin: { x: Math.random(), y: -0.1 },
          colors: ['#fbbf24','#facc15','#fef3c7','#f59e0b'],
        })
        if (Date.now() < end) requestAnimationFrame(tick)
      }
      tick()
      return
    }
    case 'straightFlush':
      confetti({ particleCount: 120, spread: 100, startVelocity: 35, origin: { y: 0.5 }, colors: ['#fbbf24','#facc15','#f59e0b'] })
      return
    case 'fourOfAKind':
      confetti({ particleCount: 70, spread: 70, origin: { y: 0.55 }, colors: ['#dc2626','#f87171','#fca5a5'] })
      return
  }
}

interface Stats { total: number; unique: number; dupes: number; trivialDupes: number }
interface ResultState {
  isDuplicate: boolean; isTrivial: boolean; knownName: string | null
  hash: string; disorderBits: number; shuffleType: ShuffleType; shuffleDepth: number; timestamp: Date; deck: Card[]
}

export default function Home() {
  const [deck, setDeck]                     = useState<Card[]>(() => newDeck())
  const [method, setMethod]                 = useState<ShuffleType>('cryptoRandom')
  const [stats, setStats]                   = useState<Stats>({ total: 0, unique: 0, dupes: 0, trivialDupes: 0 })
  const [statsLoading, setStatsLoading]     = useState(true)
  const [result, setResult]                 = useState<ResultState | null>(null)
  const [realtimeStatus, setRealtimeStatus] = useState<'connecting'|'connected'|'disconnected'>('connecting')
  const [perfectRiffleCount, setPerfectRiffleCount] = useState(0)
  const [showRiffleModal, setShowRiffleModal]         = useState(false)
  const shuffleDepthRef = useRef(0)  // genuine shuffles since last deterministic base (max 7)
  const [mixDepth, setMixDepth]             = useState(0)  // mirrors shuffleDepthRef for live display
  // Animation state
  const [animatingMethod, setAnimatingMethod] = useState<ShuffleType | null>(null)
  const animDeckRef = useRef<Card[]>(deck)  // deck shown during animation (pre-shuffle)

  // Pickup52 state
  const [pickup52Active, setPickup52Active] = useState(false)

  // Auto-shuffle
  const [auto, setAuto]   = useState(false)
  const autoRef           = useRef(auto)
  autoRef.current         = auto
  const autoTimer         = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isShufflingRef    = useRef(false)

  useEffect(() => {
    console.log(
      '%cThere are 80658175170943878571660636856403766975289505440883277824000000000000 possible orderings of a 52-card deck. You will not find a duplicate.',
      'font-size:13px;color:#dc2626;font-family:monospace'
    )
  }, [])

  useEffect(() => {
    fetch('/api/stats')
      .then(r => r.json())
      .then(d => {
        setStats({ total: d.total, unique: d.unique, dupes: d.dupes, trivialDupes: d.trivial_dupes ?? 0 })
      })
      .catch(() => {})
      .finally(() => setStatsLoading(false))
  }, [])

  useEffect(() => {
    const channel = supabase.channel('presence-check').subscribe(status => {
      if (status === 'SUBSCRIBED') setRealtimeStatus('connected')
      else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') setRealtimeStatus('disconnected')
    })
    return () => { supabase.removeChannel(channel) }
  }, [])

  // ── core shuffle (for all methods except pickup52) ─────────
  const doShuffle = useCallback(async (overrideDeck?: Card[]) => {
    if (isShufflingRef.current) return
    isShufflingRef.current = true

    const currentDeck = overrideDeck ?? deck

    const newOrder     = SHUFFLE_METHODS[method](currentDeck)
    const disorderBits = estimateDisorderBits(newOrder)
    const hash         = await hashDeck(newOrder)
    const deckState   = serializeDeck(newOrder)

    // Advance shuffle depth: cryptoRandom = immediately fully random (7),
    // naturalRiffle = +1 toward 7, operations = reset to 0.
    const nextDepth = method === 'cryptoRandom' ? 7
                    : method === 'naturalRiffle' ? Math.min(shuffleDepthRef.current + 1, 7)
                    : 0
    shuffleDepthRef.current = nextDepth
    setMixDepth(nextDepth)

    // Track perfect riffle streak
    if (method === 'perfectRiffle') {
      const next = perfectRiffleCount + 1
      setPerfectRiffleCount(next)
      if (next % 8 === 0) setShowRiffleModal(true)
    } else {
      setPerfectRiffleCount(0)
    }

    // Show animation (except pickup52 which has its own UI)
    animDeckRef.current = currentDeck
    setAnimatingMethod(method)

    // API call races with animation
    const apiPromise = fetch('/api/shuffle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deck_hash: hash, shuffle_type: method, deck_state: deckState, entropy_bits: disorderBits, shuffle_depth: nextDepth }),
    }).then(r => r.json()).catch(() => ({
      is_duplicate: false, is_trivial: false, known_name: null,
      total: stats.total, unique: stats.unique, dupes: stats.dupes, trivial_dupes: stats.trivialDupes,
    }))

    // Wait for animation to finish
    await new Promise(r => setTimeout(r, animDuration(method)))
    const data = await apiPromise

    setAnimatingMethod(null)
    setDeck(newOrder)
    setStats({ total: data.total, unique: data.unique, dupes: data.dupes, trivialDupes: data.trivial_dupes ?? 0 })

    // Only confetti for true (non-trivial) duplicates
    if (data.is_duplicate && !data.is_trivial) {
      const confetti = (await import('canvas-confetti')).default
      confetti({ particleCount: 200, spread: 120, origin: { y: 0.5 } })
    }

    // Celebrate rare patterns
    const patterns = findPatterns(newOrder)
    if (patterns.notable.length > 0) {
      celebrateNotable(patterns.notable[0].kind)
    }

    setResult({
      isDuplicate: data.is_duplicate,
      isTrivial:   data.is_trivial   ?? false,
      knownName:   data.known_name   ?? null,
      hash, disorderBits, shuffleType: method, shuffleDepth: nextDepth,
      timestamp: new Date(), deck: newOrder,
    })

    isShufflingRef.current = false
  }, [deck, method, perfectRiffleCount, stats])

  // ── pickup52 completion ────────────────────────────────────
  const doPickup52 = useCallback(async (orderedDeck: Card[]) => {
    setPickup52Active(false)
    isShufflingRef.current = true

    const disorderBits = estimateDisorderBits(orderedDeck)
    const hash         = await hashDeck(orderedDeck)
    const deckState = serializeDeck(orderedDeck)

    const data = await fetch('/api/shuffle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deck_hash: hash, shuffle_type: 'pickup52', deck_state: deckState, entropy_bits: disorderBits }),
    }).then(r => r.json()).catch(() => ({
      is_duplicate: false, is_trivial: false, known_name: null,
      total: stats.total, unique: stats.unique, dupes: stats.dupes, trivial_dupes: stats.trivialDupes,
    }))

    setDeck(orderedDeck)
    setStats({ total: data.total, unique: data.unique, dupes: data.dupes, trivialDupes: data.trivial_dupes ?? 0 })

    if (data.is_duplicate && !data.is_trivial) {
      const confetti = (await import('canvas-confetti')).default
      confetti({ particleCount: 200, spread: 120, origin: { y: 0.5 } })
    }

    const patterns = findPatterns(orderedDeck)
    if (patterns.notable.length > 0) {
      celebrateNotable(patterns.notable[0].kind)
    }

    setResult({
      isDuplicate: data.is_duplicate,
      isTrivial:   data.is_trivial   ?? false,
      knownName:   data.known_name   ?? null,
      hash, disorderBits, shuffleType: 'pickup52', shuffleDepth: 0,
      timestamp: new Date(), deck: orderedDeck,
    })

    shuffleDepthRef.current = 0
    setMixDepth(0)
    isShufflingRef.current = false
  }, [stats])

  // ── what happens when user hits "Shuffle" ─────────────────
  function handleShuffleClick() {
    if (method === 'pickup52') {
      setPickup52Active(true)
    } else {
      doShuffle()
    }
  }

  // ── auto-shuffle loop ─────────────────────────────────────
  useEffect(() => {
    if (auto) {
      const tick = () => {
        if (!autoRef.current) return
        doShuffle().finally(() => {
          if (autoRef.current) autoTimer.current = setTimeout(tick, 600)
        })
      }
      autoTimer.current = setTimeout(tick, 600)
    } else {
      if (autoTimer.current) clearTimeout(autoTimer.current)
    }
    return () => { if (autoTimer.current) clearTimeout(autoTimer.current) }
  }, [auto]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── spacebar shortcut ────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault()
        handleShuffleClick()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [method, doShuffle]) // eslint-disable-line react-hooks/exhaustive-deps

  function handleReset() {
    setDeck(newDeck())
    setResult(null)
    setPerfectRiffleCount(0)
    setPickup52Active(false)
    setAnimatingMethod(null)
    isShufflingRef.current = false
    shuffleDepthRef.current = 0
    setMixDepth(0)
  }

  const isShuffling = animatingMethod !== null
  const controlsProps = {
    selected: method, onSelect: (m: ShuffleType) => { setMethod(m); setPickup52Active(false) },
    onShuffle: handleShuffleClick,
    onReset: handleReset, auto, onToggleAuto: () => setAuto(a => !a),
    isShuffling,
  }

  return (
    <div className="min-h-screen bg-[#fff8f8] text-gray-900">

      {/* ── sticky header ── */}
      <header className="border-b border-red-100 bg-white/80 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div>
            <span className="font-bold text-lg tracking-tight">The Infinite Deck</span>
            <span className="hidden sm:inline text-gray-400 text-sm ml-3">52! ≈ 8 × 10⁶⁷ possible orderings</span>
          </div>
          <div className="flex items-center gap-4">
            <a href="/science" className="text-xs text-gray-400 hover:text-red-600 transition-colors hidden sm:inline">
              The science
            </a>
            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              <span className={`w-2 h-2 rounded-full ${
                realtimeStatus === 'connected'  ? 'bg-emerald-500 animate-pulse' :
                realtimeStatus === 'connecting' ? 'bg-amber-400 animate-pulse'  : 'bg-red-400'
              }`} />
              <span className="hidden sm:inline">
                {realtimeStatus === 'connected' ? 'Live' : realtimeStatus === 'connecting' ? 'Connecting…' : 'Offline'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* ── body ── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="lg:grid lg:grid-cols-[220px_1fr] lg:gap-10 xl:grid-cols-[240px_1fr]">

          {/* ── desktop sidebar ── */}
          <aside className="hidden lg:block">
            <div className="sticky top-20 bg-white border border-red-100 rounded-2xl shadow-sm p-4">
              <ShuffleControls {...controlsProps} variant="sidebar" />
              <div className="mt-4 pt-4 border-t border-red-50 text-center text-xs text-gray-300">
                Press <kbd className="font-mono bg-red-50 border border-red-100 px-1 rounded text-gray-500">Space</kbd> to shuffle
              </div>
            </div>
          </aside>

          {/* ── main content ── */}
          <main className="space-y-6 min-w-0">

            <StatsBar total={stats.total} unique={stats.unique} dupes={stats.dupes} trivialDupes={stats.trivialDupes} loading={statsLoading} />

            {(method === 'perfectRiffle' || perfectRiffleCount > 0) && <HuntTracker count={perfectRiffleCount} />}

            {(method === 'naturalRiffle' || (mixDepth > 0 && mixDepth < 7)) && <MixingTracker depth={mixDepth} />}

            {stats.total > 0 && stats.dupes === 0 && (
              <div className="text-center text-sm text-gray-500 border border-red-100 bg-white rounded-xl py-3 shadow-sm">
                0 duplicates in {stats.total.toLocaleString()} shuffles.{' '}
                <span className="text-red-500 font-medium">The space is infinite.</span>
              </div>
            )}

            {/* ── deck area: animation / picker / fan ── */}
            <AnimatePresence mode="wait">
              {animatingMethod ? (
                <motion.div
                  key="anim"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  <ShuffleAnimation method={animatingMethod} deck={animDeckRef.current} />
                </motion.div>
              ) : pickup52Active ? (
                <motion.div
                  key="picker"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  <Pickup52Picker
                    deck={deck}
                    onComplete={doPickup52}
                    onCancel={() => setPickup52Active(false)}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="fan"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  <CardFan deck={deck} />
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── mobile controls ── */}
            <div className="lg:hidden">
              <ShuffleControls {...controlsProps} variant="inline" />
            </div>

            {result && !pickup52Active && !animatingMethod && (
              <ResultCard
                isDuplicate={result.isDuplicate}
                isTrivial={result.isTrivial}
                knownName={result.knownName}
                hash={result.hash}
                disorderBits={result.disorderBits}
                shuffleType={result.shuffleType}
                shuffleDepth={result.shuffleDepth}
                timestamp={result.timestamp}
                deck={result.deck}
              />
            )}

            <HistoryFeed />
            <ScienceDrawer />

            <footer className="text-center text-xs text-gray-300 pb-4 lg:hidden">
              Press <kbd className="font-mono bg-red-50 border border-red-100 px-1.5 py-0.5 rounded text-gray-500">Space</kbd> to shuffle
            </footer>
          </main>
        </div>
      </div>

      {showRiffleModal && (
        <PerfectRiffleModal count={perfectRiffleCount} onClose={() => setShowRiffleModal(false)} />
      )}
    </div>
  )
}
