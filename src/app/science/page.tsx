import Link from 'next/link'
import { ArrowLeft, CheckCircle, AlertCircle, Info, Zap } from 'lucide-react'

export const metadata = {
  title: 'The Science — The Infinite Deck',
  description: 'How duplicate deck orderings are classified: shuffles vs operations, Diaconis depth, and what makes a true extraordinary duplicate.',
}

function Pill({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <span className={`inline-block text-xs font-mono px-2 py-0.5 rounded-full ${color}`}>
      {children}
    </span>
  )
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 space-y-4">
      <h2 className="text-xl font-bold text-gray-900 border-b border-red-100 pb-2">{title}</h2>
      {children}
    </section>
  )
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-gray-100 bg-white shadow-sm p-5 ${className}`}>
      {children}
    </div>
  )
}

function MathBlock({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 font-mono text-sm text-gray-700 overflow-x-auto">
      {children}
    </div>
  )
}

const tvDistance = [
  { k: 1, tv: '1.000', bar: 100 },
  { k: 2, tv: '1.000', bar: 100 },
  { k: 3, tv: '1.000', bar: 100 },
  { k: 4, tv: '1.000', bar: 100 },
  { k: 5, tv: '0.924', bar: 92 },
  { k: 6, tv: '0.614', bar: 61 },
  { k: 7, tv: '0.334', bar: 33 },
  { k: 8, tv: '0.167', bar: 17 },
  { k: 9, tv: '0.085', bar: 9  },
  { k: 10, tv: '0.043', bar: 4 },
  { k: 11, tv: '0.021', bar: 2 },
]

const reachability = [
  { k: 1, states: '~2^50',  decimal: '~10^15', fraction: '1 in 10^53', pct: '<0.0001%' },
  { k: 2, states: '~2^100', decimal: '~10^30', fraction: '1 in 10^38', pct: '<0.0001%' },
  { k: 3, states: '~2^150', decimal: '~10^45', fraction: '1 in 10^23', pct: '<0.0001%' },
  { k: 4, states: '~2^200', decimal: '~10^60', fraction: '1 in 10^8',  pct: '~0.000001%' },
  { k: 5, states: '≥ 52!',  decimal: '10^67+', fraction: 'full space',  pct: '~100%' },
]

export default function SciencePage() {
  return (
    <div className="min-h-screen bg-red-50/30">
      {/* Header */}
      <header className="border-b border-red-100 bg-white/80 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-600 transition-colors">
            <ArrowLeft size={15} />
            The Infinite Deck
          </Link>
          <span className="text-sm font-medium text-gray-700">Classification Logic</span>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-12">

        {/* Hero */}
        <div className="space-y-3">
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">
            What makes a duplicate truly extraordinary?
          </h1>
          <p className="text-gray-500 leading-relaxed">
            Not all repeated deck orderings are created equal. Some are mathematically guaranteed.
            Some are statistically expected. Only one kind — a genuine random collision in a space
            of 8×10<sup>67</sup> — is worth calling extraordinary.
          </p>
        </div>

        {/* TOC */}
        <Card>
          <p className="text-xs uppercase tracking-wider text-gray-400 mb-3">On this page</p>
          <ol className="space-y-1 text-sm text-red-600">
            {[
              ['#claim',          'The claim and what it actually means'],
              ['#categories',     'Shuffles vs operations'],
              ['#depth',          'Shuffle depth and the Diaconis theorem'],
              ['#known',          'Known orderings'],
              ['#matrix',         'The full classification matrix'],
              ['#math',           'The math: entropy, birthday paradox, SHA-256'],
            ].map(([href, label]) => (
              <li key={href}>
                <a href={href} className="hover:underline">{label}</a>
              </li>
            ))}
          </ol>
        </Card>

        {/* 1. The claim */}
        <Section id="claim" title="The claim and what it actually means">
          <p className="text-sm text-gray-600 leading-relaxed">
            The folk theorem — <em>"every deck shuffle has never been seen before"</em> — is
            implicitly about a <strong>genuinely random shuffle starting from an unknown state</strong>.
            No one making that claim has in mind:
          </p>
          <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside leading-relaxed">
            <li>Cutting a new deck once (33 possible outcomes)</li>
            <li>Performing a perfect out-shuffle (one of 8 deterministic states)</li>
            <li>Manually arranging cards in a known order</li>
          </ul>
          <p className="text-sm text-gray-600 leading-relaxed">
            Those aren't shuffles in the probabilistic sense — they're card <em>operations</em>.
            The uniqueness claim only holds when genuine entropy is injected. This app enforces
            that distinction explicitly.
          </p>
        </Section>

        {/* 2. Shuffles vs operations */}
        <Section id="categories" title="Shuffles vs operations">
          <p className="text-sm text-gray-600 leading-relaxed">
            Every method is classified as either a <strong>shuffle</strong> (injects real entropy,
            subject to the uniqueness thesis) or an <strong>operation</strong> (deterministic or
            user-controlled — explicitly outside the thesis).
          </p>

          <div className="grid sm:grid-cols-2 gap-4">
            <Card className="border-emerald-100">
              <p className="text-xs uppercase tracking-wider text-emerald-600 font-medium mb-3">Shuffles</p>
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-semibold text-gray-800">Crypto Random</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Fisher-Yates using <code>crypto.getRandomValues()</code>.
                    Full 225.58 bits of entropy — every output is cryptographically indistinguishable
                    from uniform. Always counts as depth&nbsp;7 (fully randomized in one step).
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-800">Natural Riffle</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Random split (18–34 cards) with burst interleave (1–3 cards per hand).
                    ~40–60 bits per shuffle. Requires 7 riffles from a known starting point
                    to achieve statistical independence — see below.
                  </p>
                </div>
              </div>
            </Card>

            <Card className="border-amber-100">
              <p className="text-xs uppercase tracking-wider text-amber-600 font-medium mb-3">Operations</p>
              <div className="space-y-2 text-xs text-gray-500">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-gray-700">Perfect Riffle</span>
                  <span>0 bits — fully deterministic 8-cycle</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-gray-700">Cut</span>
                  <span>~5 bits — only 33 possible outputs from any state</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-gray-700">Overhand</span>
                  <span>~20–35 bits — reproducible via Pickup 52</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-gray-700">Pickup 52</span>
                  <span>user-chosen — explicitly intentional</span>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-3 pt-3 border-t border-amber-50">
                A duplicate produced by any operation is always a <strong>Predictable Repeat</strong>,
                regardless of how the original state was created. Operations cannot produce
                an extraordinary duplicate by definition.
              </p>
            </Card>
          </div>
        </Section>

        {/* 3. Shuffle depth */}
        <Section id="depth" title="Shuffle depth and the Diaconis theorem">
          <p className="text-sm text-gray-600 leading-relaxed">
            Even a genuine shuffle method doesn't immediately randomize the deck if it starts
            from a known or structured state. Persi Diaconis and Dave Bayer proved in 1992
            that exactly <strong>7 riffle shuffles</strong> are required for a 52-card deck
            to reach a statistically uniform distribution. Below that threshold, the deck retains
            measurable structure from its previous state.
          </p>

          <Card>
            <p className="text-xs uppercase tracking-wider text-gray-400 mb-3">
              Total variation distance from uniform — riffle shuffles of 52 cards
              <span className="ml-2 font-normal normal-case">(Bayer &amp; Diaconis 1992)</span>
            </p>
            <p className="text-xs text-gray-400 mb-4">
              TV distance = 0 means perfectly random. TV distance = 1 means completely structured.
              The "sharp threshold" cliff falls at k = 7.
            </p>
            <div className="space-y-2">
              {tvDistance.map(({ k, tv, bar }) => (
                <div key={k} className="flex items-center gap-3">
                  <span className="text-xs font-mono text-gray-500 w-16 shrink-0">
                    {k} riffle{k === 1 ? '' : 's'}
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${k >= 7 ? 'bg-emerald-400' : 'bg-red-400'}`}
                      style={{ width: `${bar}%` }}
                    />
                  </div>
                  <span className={`text-xs font-mono w-12 text-right shrink-0 ${k >= 7 ? 'text-emerald-600' : 'text-red-500'}`}>
                    {tv}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <p className="text-sm text-gray-600 leading-relaxed">
            This app tracks <strong>shuffle depth</strong> — the number of genuine shuffles
            performed since the last known/deterministic starting state:
          </p>

          <MathBlock>
            depth(cryptoRandom)  = 7  {/* immediately fully random */}{'\n'}
            depth(naturalRiffle) = min(prev_depth + 1, 7){'\n'}
            depth(any operation) = 0  {/* resets to deterministic base */}
          </MathBlock>

          <p className="text-sm text-gray-600 leading-relaxed">
            A naturalRiffle duplicate at depth &lt; 7 is classified as a <strong>Predictable Repeat</strong>,
            not an extraordinary duplicate. The following table shows how much of the 52! space
            is reachable after k riffles from a known starting state (using ~50 bits entropy per riffle):
          </p>

          <Card>
            <p className="text-xs uppercase tracking-wider text-gray-400 mb-3">Reachable fraction of 52! ≈ 10^67.9 orderings</p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-gray-400 border-b border-gray-100">
                    <th className="text-left pb-2 font-medium">Riffles</th>
                    <th className="text-left pb-2 font-medium">Reachable states</th>
                    <th className="text-left pb-2 font-medium">Fraction of 52!</th>
                    <th className="text-left pb-2 font-medium">Classification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {reachability.map(({ k, states, decimal, fraction, pct }) => (
                    <tr key={k} className="text-gray-600">
                      <td className="py-2 font-mono">{k}</td>
                      <td className="py-2 font-mono">{states} ({decimal})</td>
                      <td className="py-2 font-mono text-red-500">{fraction}</td>
                      <td className="py-2">
                        {k < 5
                          ? <span className="text-amber-600">Predictable repeat if dupe</span>
                          : <span className="text-emerald-600">Extraordinary if dupe</span>
                        }
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-gray-400 mt-3 pt-3 border-t border-gray-100">
              Approximation: each natural riffle adds ~50 bits of entropy (midpoint of 40–60 bit range).
              Reachable states ≈ 2^(k × 50), capped at 52!.
            </p>
          </Card>
        </Section>

        {/* 4. Known orderings */}
        <Section id="known" title="Known orderings">
          <p className="text-sm text-gray-600 leading-relaxed">
            Some deck states are pre-computed and stored at startup. Any shuffle that produces
            one of these states — regardless of method — is immediately classified as a known
            ordering on first occurrence, and a predictable repeat on any subsequent occurrence.
          </p>
          <Card>
            <p className="text-xs uppercase tracking-wider text-gray-400 mb-3">Seeded known orderings (9 total)</p>
            <div className="space-y-2 text-sm text-gray-600">
              <div className="flex gap-3">
                <span className="font-mono text-red-500 shrink-0">×1</span>
                <span>New-deck order — A♠ 2♠ … K♠ A♥ … K♣ (factory sequence)</span>
              </div>
              <div className="flex gap-3">
                <span className="font-mono text-red-500 shrink-0">×8</span>
                <span>
                  Perfect out-shuffle states from new deck — positions 1 through 8 of the cycle.
                  The 8th returns to new-deck order (2<sup>8</sup> ≡ 1 mod 51, proven by Morris 1995).
                </span>
              </div>
            </div>
          </Card>
          <p className="text-sm text-gray-600 leading-relaxed">
            The perfect-riffle 8-cycle is a group-theoretic consequence of the Faro shuffle:
            each out-shuffle doubles card positions modulo 51. After 8 doublings,
            2<sup>8</sup> = 256 ≡ 1 (mod 51), returning every card to its original position.
          </p>
          <MathBlock>
            card at position p → position 2p mod 51{'\n'}
            after 8 perfect riffles: 2^8 × p ≡ 256p ≡ 1×p (mod 51){'\n'}
            → deck restored to original order
          </MathBlock>
        </Section>

        {/* 5. Classification matrix */}
        <Section id="matrix" title="The full classification matrix">
          <p className="text-sm text-gray-600 leading-relaxed">
            Every shuffle result maps to one of four states, driven by two boolean flags:
            <code className="mx-1 text-xs bg-gray-100 px-1.5 py-0.5 rounded">is_duplicate</code>
            (hash was seen before) and
            <code className="mx-1 text-xs bg-gray-100 px-1.5 py-0.5 rounded">is_trivial</code>
            (ordering was predictable).
          </p>

          <div className="space-y-3">
            {/* Never seen before */}
            <div className="flex gap-4 items-start rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <CheckCircle size={18} className="text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-semibold text-emerald-700">Never seen before</span>
                  <Pill color="bg-emerald-100 text-emerald-700">is_duplicate=false · is_trivial=false</Pill>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">
                  This hash has never been recorded. The deck ordering is genuinely new to the global
                  database. Applies to all first-occurrence shuffles and first-occurrence operations
                  that don't match a known ordering.
                </p>
              </div>
            </div>

            {/* Known ordering */}
            <div className="flex gap-4 items-start rounded-xl border border-amber-200 bg-amber-50 p-4">
              <Info size={18} className="text-amber-500 shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-semibold text-amber-700">Known ordering</span>
                  <Pill color="bg-amber-100 text-amber-700">is_duplicate=false · is_trivial=true</Pill>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">
                  First occurrence of a pre-seeded state (new-deck order or one of the 8 perfect-riffle
                  cycle states). The hash is new to the database but the ordering was anticipated.
                  Does not increment any counter.
                </p>
              </div>
            </div>

            {/* Predictable repeat */}
            <div className="flex gap-4 items-start rounded-xl border border-amber-300 bg-amber-50 p-4">
              <AlertCircle size={18} className="text-amber-500 shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="text-sm font-semibold text-amber-700">Predictable repeat</span>
                  <Pill color="bg-amber-100 text-amber-700">is_duplicate=true · is_trivial=true</Pill>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed mb-2">
                  Hash was seen before AND the repeat was expected. Increments <code className="text-xs bg-amber-100 px-1 rounded">trivial_dupes</code>.
                  Triggered by any of:
                </p>
                <ul className="text-xs text-gray-600 space-y-1 list-disc list-inside leading-relaxed">
                  <li>Any <strong>operation</strong> (perfectRiffle, cut, overhand, pickup52) — deterministic by definition</li>
                  <li><strong>naturalRiffle at depth 1–6</strong> from a known/deterministic starting state — deck not yet randomized per Diaconis</li>
                  <li>Any method producing a <strong>known ordering</strong> hash</li>
                </ul>
              </div>
            </div>

            {/* Extraordinary */}
            <div className="flex gap-4 items-start rounded-xl border border-red-400 bg-red-50 p-4">
              <Zap size={18} className="text-red-600 shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="text-sm font-semibold text-red-700">⚡ Extraordinary duplicate</span>
                  <Pill color="bg-red-100 text-red-700">is_duplicate=true · is_trivial=false</Pill>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed mb-2">
                  Hash was seen before AND the repeat was not predictable. Increments <code className="text-xs bg-red-100 px-1 rounded">dupes</code>.
                  Only reachable by:
                </p>
                <ul className="text-xs text-gray-600 space-y-1 list-disc list-inside leading-relaxed">
                  <li><strong>cryptoRandom</strong> producing a previously seen hash — probability ~1 in 8×10<sup>67</sup></li>
                  <li><strong>naturalRiffle at depth ≥ 7</strong> from a known base, or from a genuinely unknown base</li>
                </ul>
                <p className="text-xs text-gray-500 mt-2 italic">
                  If this counter ever reaches 1, either your random number generator is broken,
                  or you've witnessed something that should statistically never happen in the lifetime
                  of the universe.
                </p>
              </div>
            </div>
          </div>

          <p className="text-sm text-gray-600 leading-relaxed">
            The database function <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">record_shuffle()</code> enforces
            this atomically using Postgres's <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">UNIQUE</code> constraint
            and exception handler — no two concurrent shuffles can race to claim the same hash.
          </p>
        </Section>

        {/* 6. The math */}
        <Section id="math" title="The math: entropy, birthday paradox, SHA-256">

          <Card>
            <h3 className="text-sm font-semibold text-gray-800 mb-1">Shannon Entropy</h3>
            <p className="text-xs text-gray-500 leading-relaxed mb-3">
              The entropy of a shuffle is the number of bits needed to represent its outcome.
              A perfectly uniform random shuffle of 52 cards has:
            </p>
            <MathBlock>
              H = log₂(52!) ≈ 225.58 bits
            </MathBlock>
            <p className="text-xs text-gray-500 leading-relaxed mt-3">
              For comparison: a 256-bit AES key has 256 bits. A single cryptoRandom shuffle
              contains nearly as much entropy as an encryption key. A cut contains only ~5 bits.
            </p>
          </Card>

          <Card>
            <h3 className="text-sm font-semibold text-gray-800 mb-1">Birthday Paradox</h3>
            <p className="text-xs text-gray-500 leading-relaxed mb-3">
              The birthday paradox asks: how many random draws from a space of size N before
              a 50% chance of collision? The answer is approximately √(N × ln 2) ≈ 0.83√N.
            </p>
            <MathBlock>
              N = 52! ≈ 8 × 10^67{'\n'}
              50% collision threshold ≈ √(52! × ln 2) ≈ 9.3 × 10^33 shuffles{'\n'}
              {'\n'}
              At 1 shuffle/second: ~3 × 10^26 years
            </MathBlock>
            <p className="text-xs text-gray-500 leading-relaxed mt-3">
              The age of the universe is ~1.4 × 10<sup>10</sup> years. You would need to shuffle
              at one per second for 10<sup>16</sup> times the age of the universe before reaching
              even a 50% chance of a true duplicate.
            </p>
          </Card>

          <Card>
            <h3 className="text-sm font-semibold text-gray-800 mb-1">SHA-256 Collision Resistance</h3>
            <p className="text-xs text-gray-500 leading-relaxed mb-3">
              The app hashes each deck state using SHA-256 before storing it. SHA-256 produces
              a 256-bit digest, so two different deck states mapping to the same hash would
              require a SHA-256 collision — computationally infeasible with current hardware.
            </p>
            <MathBlock>
              SHA-256 collision resistance: 2^128 operations (birthday attack){'\n'}
              Deck space: 52! ≈ 2^225.6 states{'\n'}
              {'\n'}
              Deck-space collisions are ~10^29× harder than SHA-256 collisions
            </MathBlock>
            <p className="text-xs text-gray-500 leading-relaxed mt-3">
              Even Grover's quantum search algorithm — the best known quantum attack — would
              only reduce SHA-256's effective strength to ~128 bits. The hash is not the
              bottleneck; the 52! deck space is.
            </p>
          </Card>

          <Card>
            <h3 className="text-sm font-semibold text-gray-800 mb-1">The Diaconis–Bayer Formula</h3>
            <p className="text-xs text-gray-500 leading-relaxed mb-3">
              Bayer and Diaconis derived an exact formula for the total variation distance from
              uniform after k riffle shuffles of n cards. For large n the dominant term is:
            </p>
            <MathBlock>
              d(k) ≈ 1 − 2Φ(−(3/4)^(k/2) × √(n/4)) + O(n^(−1/2)){'\n'}
              {'\n'}
              where Φ is the standard normal CDF and n = 52{'\n'}
              {'\n'}
              At k = 7: d ≈ 0.334  (still 33% non-random){'\n'}
              At k = 8: d ≈ 0.167  (17% non-random — diminishing returns)
            </MathBlock>
            <p className="text-xs text-gray-500 leading-relaxed mt-3">
              The "sharp threshold" phenomenon: the deck looks almost completely ordered for
              k ≤ 6, then transitions sharply toward uniform between k = 7 and k = 11.
              This is the mathematical basis for the depth-7 threshold in this app.
            </p>
          </Card>
        </Section>

        {/* Footer */}
        <div className="pt-4 border-t border-red-100 flex items-center justify-between text-xs text-gray-400">
          <Link href="/" className="flex items-center gap-1.5 hover:text-red-500 transition-colors">
            <ArrowLeft size={12} />
            Back to the deck
          </Link>
          <span>Bayer &amp; Diaconis (1992) · Morris (1995) · Shannon (1948)</span>
        </div>
      </div>
    </div>
  )
}
