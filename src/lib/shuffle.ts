export type Suit = '♠' | '♥' | '♦' | '♣'
export type Value = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K'
export type ShuffleType = 'cryptoRandom' | 'perfectRiffle' | 'naturalRiffle' | 'overhand' | 'cut' | 'pickup52'

export interface Card {
  suit: Suit
  value: Value
  red: boolean
}

const SUITS: Suit[] = ['♠', '♥', '♦', '♣']
const VALUES: Value[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const RED_SUITS = new Set<Suit>(['♥', '♦'])

export function newDeck(): Card[] {
  const deck: Card[] = []
  for (const suit of SUITS) {
    for (const value of VALUES) {
      deck.push({ suit, value, red: RED_SUITS.has(suit) })
    }
  }
  return deck
}

// Fisher-Yates with crypto.getRandomValues()
export function cryptoRandom(deck: Card[]): Card[] {
  const d = [...deck]
  const buf = new Uint32Array(d.length)
  crypto.getRandomValues(buf)
  for (let i = d.length - 1; i > 0; i--) {
    const j = buf[i] % (i + 1)
    ;[d[i], d[j]] = [d[j], d[i]]
  }
  return d
}

// Perfect out-shuffle: exact 26/26 split, perfect interleave
export function perfectRiffle(deck: Card[]): Card[] {
  const top = deck.slice(0, 26)
  const bottom = deck.slice(26)
  const result: Card[] = []
  for (let i = 0; i < 26; i++) {
    result.push(top[i], bottom[i])
  }
  return result
}

// Natural riffle: random split 18–34, burst interleave 1–3 cards per hand
export function naturalRiffle(deck: Card[]): Card[] {
  const splitPoint = 18 + Math.floor(Math.random() * 17) // 18..34
  const left = deck.slice(0, splitPoint)
  const right = deck.slice(splitPoint)
  const result: Card[] = []

  while (left.length > 0 || right.length > 0) {
    const leftBurst = Math.min(left.length, 1 + Math.floor(Math.random() * 3))
    result.push(...left.splice(0, leftBurst))
    const rightBurst = Math.min(right.length, 1 + Math.floor(Math.random() * 3))
    result.push(...right.splice(0, rightBurst))
  }
  return result
}

// Overhand: pull 1–7 card packets from top to bottom
export function overhand(deck: Card[]): Card[] {
  let d = [...deck]
  const passes = 5 + Math.floor(Math.random() * 5)
  for (let p = 0; p < passes; p++) {
    const result: Card[] = []
    while (d.length > 0) {
      const packet = Math.min(d.length, 1 + Math.floor(Math.random() * 7))
      result.unshift(...d.splice(0, packet))
    }
    d = result
  }
  return d
}

// Cut: split at random point 10–42, swap halves
export function cut(deck: Card[]): Card[] {
  const point = 10 + Math.floor(Math.random() * 33)
  return [...deck.slice(point), ...deck.slice(0, point)]
}

// Fisher-Yates with Math.random() (weaker)
export function pickup52(deck: Card[]): Card[] {
  const d = [...deck]
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[d[i], d[j]] = [d[j], d[i]]
  }
  return d
}

export const SHUFFLE_METHODS: Record<ShuffleType, (deck: Card[]) => Card[]> = {
  cryptoRandom,
  perfectRiffle,
  naturalRiffle,
  overhand,
  cut,
  pickup52,
}

// Theoretical max: log2(52!) ≈ 225.58 bits
export const MAX_ENTROPY = 225.58

export async function hashDeck(deck: Card[]): Promise<string> {
  const serialized = deck.map(c => `${c.value}${c.suit[0] === '♠' ? 'S' : c.suit[0] === '♥' ? 'H' : c.suit[0] === '♦' ? 'D' : 'C'}`).join(',')
  const encoder = new TextEncoder()
  const data = encoder.encode(serialized)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

export function serializeDeck(deck: Card[]): string {
  return deck.map(c => {
    const s = c.suit === '♠' ? 'S' : c.suit === '♥' ? 'H' : c.suit === '♦' ? 'D' : 'C'
    return `${c.value}${s}`
  }).join(',')
}

const NEW_DECK_SERIAL = serializeDeck(newDeck())

export function isNewDeck(deck: Card[]): boolean {
  return serializeDeck(deck) === NEW_DECK_SERIAL
}

export const SHUFFLE_DESCRIPTIONS: Record<ShuffleType, string> = {
  cryptoRandom:  'Cryptographically secure Fisher-Yates — maximum entropy',
  perfectRiffle: 'Exact 26/26 split, perfect interleave — deterministic',
  naturalRiffle: 'Random split with burst interleave — like a real riffle',
  overhand:      'Repeated packet pulls — common but low entropy',
  cut:           'Single cut at a random point — only ~5 bits of entropy',
  pickup52:      'Fisher-Yates with Math.random() — weaker PRNG',
}

// ── Pattern detection ────────────────────────────────────────────────────────

const VALUE_INDEX: Record<Value, number> = {
  A: 0, '2': 1, '3': 2, '4': 3, '5': 4, '6': 5, '7': 6,
  '8': 7, '9': 8, '10': 9, J: 10, Q: 11, K: 12,
}

export interface SortedRun  { length: number; start: number; end: number; ascending: boolean }
export interface SuitRun    { length: number; start: number; end: number; suit: Suit }
export interface ColorRun   { length: number; start: number; end: number; red: boolean }

export type NotableKind =
  | 'suitBlock' | 'colorHalf' | 'royalFlush' | 'straightFlush' | 'fourOfAKind'

export interface NotablePattern {
  kind: NotableKind
  name: string
  blurb: string
  start: number   // 0-indexed
  length: number
  rarity: string
}

export interface ShufflePatterns {
  longestSortedRun: SortedRun
  longestSuitRun:   SuitRun
  longestColorRun:  ColorRun
  notable:          NotablePattern[]
}

export function findPatterns(deck: Card[]): ShufflePatterns {
  // Longest sorted run (strict +1 or -1, A is low — no wrap)
  let bestSorted: SortedRun = { length: 1, start: 0, end: 0, ascending: true }
  {
    let runStart = 0
    let runAsc: boolean | null = null
    for (let i = 1; i < deck.length; i++) {
      const diff = VALUE_INDEX[deck[i].value] - VALUE_INDEX[deck[i - 1].value]
      if (diff === 1 || diff === -1) {
        const asc = diff === 1
        if (runAsc !== asc) { runStart = i - 1; runAsc = asc }
        const len = i - runStart + 1
        if (len > bestSorted.length) bestSorted = { length: len, start: runStart, end: i, ascending: asc }
      } else {
        runStart = i
        runAsc = null
      }
    }
  }

  // Longest same-suit run
  let bestSuit: SuitRun = { length: 1, start: 0, end: 0, suit: deck[0].suit }
  {
    let runStart = 0
    for (let i = 1; i < deck.length; i++) {
      if (deck[i].suit !== deck[i - 1].suit) runStart = i
      const len = i - runStart + 1
      if (len > bestSuit.length) bestSuit = { length: len, start: runStart, end: i, suit: deck[i].suit }
    }
  }

  // Longest same-color run
  let bestColor: ColorRun = { length: 1, start: 0, end: 0, red: deck[0].red }
  {
    let runStart = 0
    for (let i = 1; i < deck.length; i++) {
      if (deck[i].red !== deck[i - 1].red) runStart = i
      const len = i - runStart + 1
      if (len > bestColor.length) bestColor = { length: len, start: runStart, end: i, red: deck[i].red }
    }
  }

  // Notable patterns — claim positions in rarity order to avoid overlap
  const notable: NotablePattern[] = []
  const claimed = new Set<number>()
  const isFree = (s: number, n: number) => {
    for (let k = s; k < s + n; k++) if (claimed.has(k)) return false
    return true
  }
  const claim = (s: number, n: number) => {
    for (let k = s; k < s + n; k++) claimed.add(k)
  }

  // 1. Suit block — all 13 of a suit adjacent (astronomical)
  for (let i = 0; i <= deck.length - 13; i++) {
    let ok = true
    for (let k = i + 1; k < i + 13; k++) if (deck[k].suit !== deck[i].suit) { ok = false; break }
    if (ok) {
      notable.push({
        kind: 'suitBlock',
        name: `Entire ${deck[i].suit} suit clustered`,
        blurb: `All 13 ${deck[i].suit} cards adjacent`,
        start: i, length: 13, rarity: '~1 in 1.6 × 10¹²',
      })
      claim(i, 13)
      break
    }
  }

  // 2. Color half — first 26 or last 26 all same color (astronomical)
  if (isFree(0, 26)) {
    const allRed = deck.slice(0, 26).every(c => c.red)
    const allBlk = deck.slice(0, 26).every(c => !c.red)
    if (allRed || allBlk) {
      notable.push({
        kind: 'colorHalf',
        name: `${allRed ? 'Red' : 'Black'} top half`,
        blurb: `First 26 cards are all ${allRed ? 'red' : 'black'}`,
        start: 0, length: 26, rarity: '~1 in 5 × 10¹⁴',
      })
      claim(0, 26)
    }
  }
  if (isFree(26, 26)) {
    const allRed = deck.slice(26).every(c => c.red)
    const allBlk = deck.slice(26).every(c => !c.red)
    if (allRed || allBlk) {
      notable.push({
        kind: 'colorHalf',
        name: `${allRed ? 'Red' : 'Black'} bottom half`,
        blurb: `Last 26 cards are all ${allRed ? 'red' : 'black'}`,
        start: 26, length: 26, rarity: '~1 in 5 × 10¹⁴',
      })
      claim(26, 26)
    }
  }

  // 3. Royal flush — A,K,Q,J,10 of same suit adjacent, any order
  const ROYAL: Value[] = ['A', 'K', 'Q', 'J', '10']
  for (let i = 0; i <= deck.length - 5; i++) {
    if (!isFree(i, 5)) continue
    const w = deck.slice(i, i + 5)
    if (!w.every(c => c.suit === w[0].suit)) continue
    const vs = new Set(w.map(c => c.value))
    if (vs.size === 5 && ROYAL.every(v => vs.has(v))) {
      const seq = w.map(c => c.value).join(' ')
      notable.push({
        kind: 'royalFlush',
        name: `Royal flush ${w[0].suit}`,
        blurb: `A K Q J 10 of ${w[0].suit} adjacent — ${seq}`,
        start: i, length: 5, rarity: '~1 in 13,500',
      })
      claim(i, 5)
      i += 4
    }
  }

  // 4. Straight flush — 5+ same-suit cards adjacent with strict ±1 value diffs
  for (let i = 0; i <= deck.length - 5; i++) {
    if (!isFree(i, 5)) continue
    const first = deck[i]
    let ascLen = 1, descLen = 1
    for (let k = i + 1; k < deck.length; k++) {
      if (deck[k].suit !== first.suit) break
      const d = VALUE_INDEX[deck[k].value] - VALUE_INDEX[deck[k - 1].value]
      if (d === 1)       { ascLen++; descLen = 1 }
      else if (d === -1) { descLen++; ascLen = 1 }
      else break
    }
    const len = Math.max(ascLen, descLen)
    if (len >= 5 && isFree(i, len)) {
      notable.push({
        kind: 'straightFlush',
        name: `Straight flush ${first.suit}`,
        blurb: `${len} consecutive ${first.suit} cards in ${ascLen >= 5 ? 'ascending' : 'descending'} order`,
        start: i, length: len,
        rarity: len === 5 ? '~1 in 90,000' : `~1 in ${(90000 * Math.pow(13, len - 5)).toLocaleString()}`,
      })
      claim(i, len)
      i += len - 1
    }
  }

  // 5. Four of a kind clustered — all 4 of one value adjacent
  for (let i = 0; i <= deck.length - 4; i++) {
    if (!isFree(i, 4)) continue
    const v = deck[i].value
    if (deck[i + 1].value === v && deck[i + 2].value === v && deck[i + 3].value === v) {
      notable.push({
        kind: 'fourOfAKind',
        name: `Four ${v}s clustered`,
        blurb: `All four ${v}s adjacent`,
        start: i, length: 4, rarity: '~1 in 425',
      })
      claim(i, 4)
      i += 3
    }
  }

  return { longestSortedRun: bestSorted, longestSuitRun: bestSuit, longestColorRun: bestColor, notable }
}

// ── Arrangement disorder (Bayer–Diaconis rising sequences) ───────────────────
//
// A single arrangement has no "entropy" — that is a property of a distribution.
// But we can measure how *disordered* one deck is. A rising sequence is a
// maximal set of consecutively-valued cards that appear in increasing position
// order. A sorted deck has 1; a uniformly random deck ~26; a reversed deck 52.
//
// Each riffle at most doubles the rising-sequence count, so an arrangement with
// r rising sequences needs ≥ ⌈log₂ r⌉ riffles to be produced from a sorted deck
// (Bayer & Diaconis 1992). We report disorder as
//   log₂( #{ arrangements at most this disordered } ) = log₂( Σ_{k<r} A(52,k) )
// where A is the Eulerian number. This runs 0 bits (sorted, r=1) up to
// log₂(52!) ≈ 225.58 bits (r=52); a uniformly random deck lands just shy of max.

const CANON_SUITS: Suit[] = ['♠', '♥', '♦', '♣']

function cardRank(c: Card): number {
  return CANON_SUITS.indexOf(c.suit) * 13 + VALUE_INDEX[c.value]
}

// Number of rising sequences in the arrangement (1 = sorted … 52 = reversed).
export function risingSequences(deck: Card[]): number {
  const pos = new Array<number>(deck.length)
  for (let i = 0; i < deck.length; i++) pos[cardRank(deck[i])] = i
  let descents = 0
  for (let v = 1; v < deck.length; v++) if (pos[v] < pos[v - 1]) descents++
  return descents + 1
}

// Eulerian numbers A(n,k), k = 0..n-1. Computed in double precision — values
// stay below 52! ≈ 8×10⁶⁷ (well within Number range), and we only need their
// magnitude for a log, so the loss of integer precision is irrelevant.
function eulerianRow(n: number): number[] {
  let row: number[] = [1]
  for (let m = 2; m <= n; m++) {
    const next: number[] = new Array(m).fill(0)
    for (let k = 0; k < m; k++) {
      const left  = (k + 1) * (row[k] ?? 0)
      const right = (m - k) * (k > 0 ? row[k - 1] : 0)
      next[k] = left + right
    }
    row = next
  }
  return row
}

// CUM_LOG2_BY_R[r] = log₂(Σ_{k=0}^{r-1} A(52,k)), valid for r = 1..52.
const CUM_LOG2_BY_R: number[] = (() => {
  const row = eulerianRow(52)
  const out = new Array<number>(53).fill(0)
  let cum = 0
  for (let k = 0; k < 52; k++) {
    cum += row[k]
    out[k + 1] = cum > 0 ? Math.log2(cum) : 0
  }
  return out
})()

// Estimated disorder of an arrangement, in bits (0 … ~225.58).
export function estimateDisorderBits(deck: Card[]): number {
  const r = risingSequences(deck)
  return CUM_LOG2_BY_R[r] ?? 0
}

// Minimum riffle shuffles that could have produced this arrangement from sorted.
export function minRifflesToReach(deck: Card[]): number {
  return Math.ceil(Math.log2(risingSequences(deck)))  // r=1 → 0
}
