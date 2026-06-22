# The Infinite Deck — Project Wiki

> **Keep this file current.** After every code change, run `/update-wiki` to update the relevant sections.

---

## Purpose

A global card-shuffle tracker that records every unique SHA-256 deck hash and detects true duplicates atomically in Postgres. The core thesis: 52! ≈ 8×10⁶⁷ possible orderings means no genuine shuffle has ever been repeated. The app proves this in real time.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript 5 |
| Database | Supabase (Postgres + Realtime) |
| Styling | Tailwind CSS 3 |
| Animation | Framer Motion 12 |
| Icons | Lucide React |
| Confetti | canvas-confetti |
| Deployment | Vercel |

---

## Architecture

```
Browser (client component)
  └─ page.tsx                  — all state, shuffle logic, keyboard/auto
       ├─ ShuffleControls      — method selector + action buttons
       ├─ CardFan              — deck visualizer (fan or grid view)
       ├─ ShuffleAnimation     — animated card-motion during shuffle
       ├─ Pickup52Picker       — interactive card-ordering UI
       ├─ StatsBar             — live global counters
       ├─ HuntTracker          — perfect riffle streak progress bar (0–8)
       ├─ MixingTracker        — natural riffle mixing depth bar (0–7, Diaconis)
       ├─ ResultCard           — per-shuffle outcome + hash + patterns
       ├─ HistoryFeed          — live global history via Supabase Realtime
       ├─ ScienceDrawer        — collapsible science explainers
       └─ PerfectRiffleModal   — pops on every 8th perfect riffle

API Routes (server, force-dynamic)
  ├─ POST /api/shuffle         — calls record_shuffle RPC, returns result
  ├─ GET  /api/stats           — reads stats table
  ├─ GET  /api/history         — last N shuffles from shuffles table
  └─ POST /api/admin/seed-known — seeds known_orderings (service-role protected)

Pages
  ├─ /                         — main app (client component)
  └─ /science                  — static explainer: classification logic, Diaconis theorem, entropy, birthday paradox

Supabase
  ├─ shuffles table            — one row per unique deck hash
  ├─ stats table               — single-row counters (total, dupes, trivial_dupes)
  ├─ known_orderings table     — pre-computed deterministic deck states
  └─ record_shuffle()          — atomic PL/pgSQL function (UNIQUE + exception handler)
```

---

## Database Schema

### `shuffles`
| Column | Type | Notes |
|---|---|---|
| `id` | bigserial PK | |
| `deck_hash` | char(64) UNIQUE | SHA-256 of serialized deck |
| `shuffled_at` | timestamptz | default now() |
| `shuffle_type` | text | one of the 6 method names |
| `deck_state` | text | comma-separated card tokens (e.g. `AS,2H,…`) |
| `entropy_bits` | numeric(6,2) | theoretical entropy of the method |
| `is_trivial` | boolean | true = predictable/deterministic ordering |

Index on `deck_hash`. RLS: public SELECT + INSERT.  
Realtime enabled (`supabase_realtime` publication).

### `stats`
| Column | Type | Notes |
|---|---|---|
| `id` | int PK (always 1) | single-row table |
| `total` | bigint | all shuffles ever recorded |
| `dupes` | bigint | true (non-trivial) duplicates |
| `trivial_dupes` | bigint | predictable repeat counter |

`unique = total - dupes - trivial_dupes` (computed, not stored).

### `known_orderings`
| Column | Type | Notes |
|---|---|---|
| `deck_hash` | char(64) PK | |
| `name` | text | human label |
| `description` | text | |

Seeded via `POST /api/admin/seed-known` (service-role key required).  
Currently contains: new-deck order + perfect-riffle states ×1–×7 from new deck (8-cycle total).

---

## `record_shuffle()` — Atomic Function

Central PL/pgSQL function. Called by `POST /api/shuffle` via RPC. Race-safe via UNIQUE constraint + exception handler.

**Flow:**
1. Look up `deck_hash` in `known_orderings` → `v_known_name`
2. Compute `v_is_trivial = (known_name IS NOT NULL)` — hash-based only; method alone is not sufficient
3. Attempt `INSERT INTO shuffles` — succeeds → first occurrence path
4. `unique_violation` exception → duplicate path:
   - Always increment `total`
   - If `v_is_trivial OR shuffle_type = 'pickup52'` → also increment `trivial_dupes`, return `is_trivial = true`
   - Otherwise → also increment `dupes`, return `is_trivial = false`

**Returns JSON:** `{ is_duplicate, is_trivial, known_name, total, dupes, trivial_dupes }`

**Key invariant:** `pickup52` is only classified as trivial _when it is a duplicate_ — first-occurrence pickup52 returns `is_trivial = false` so it shows "Never seen before."

---

## Migrations

| File | Purpose |
|---|---|
| `001_initial.sql` | shuffles + stats tables, RLS, basic `record_shuffle()` |
| `002_known_orderings.sql` | adds `is_trivial` column, `trivial_dupes` counter, `known_orderings` table, rewrites `record_shuffle()` with trivial classification |
| `003_pickup52_predictable.sql` | extends duplicate handler: pickup52 duplicates count as trivial (predictable repeats, not true duplicates) |
| `004_fix_total_on_duplicate.sql` | bug fix: duplicate path was not incrementing `total`, causing `unique` to decrease on every repeated shuffle |
| `005_fix_trivial_classification.sql` | bug fix: `perfectRiffle` method was unconditionally flagged trivial; triviality is now hash-only (`known_orderings` lookup) |
| `006_perfect_riffle_dupe_trivial.sql` | perfect riffle duplicates are always trivial (deterministic 8-cycle return, never a random collision); only affects the duplicate path |
| `007_operations_always_trivial.sql` | operations (`perfectRiffle`, `cut`, `overhand`, `pickup52`) are never extraordinary; only `cryptoRandom` and `naturalRiffle` can produce true duplicates |
| `008_shuffle_depth.sql` | `naturalRiffle` duplicates at depth 1–6 from a known base are trivial (Diaconis: 7 riffles needed for true randomness); `record_shuffle` gains `p_shuffle_depth integer DEFAULT 7` |

---

## Shuffle Methods

All methods start from the current in-memory deck state.

Methods are divided into two categories that drive duplicate classification:

**Shuffles** — subject to the uniqueness thesis; a duplicate is extraordinary:
| Method | Key | Process entropy* | Notes |
|---|---|---|---|
| Crypto Random | `cryptoRandom` | 225.58 bits (max) | Fisher-Yates with `crypto.getRandomValues()` |
| Natural Riffle | `naturalRiffle` | ~40–60 bits | Random split 18–34 cards, burst interleave 1–3 cards per hand |

**Operations** — deterministic or user-controlled; duplicates are always predictable repeats:
| Method | Key | Process entropy* | Notes |
|---|---|---|---|
| Perfect Riffle | `perfectRiffle` | 0 bits | Exact 26/26 split, perfect interleave — fully deterministic. 8-cycle: 8 perfect riffles restore new-deck order (2⁸ ≡ 1 mod 51) |
| Cut | `cut` | ~5 bits | Single cut at random point 10–42; only log₂(33) ≈ 5 bits. Reproducible from any known starting state. |
| Overhand | `overhand` | ~20–35 bits | 5–10 passes of 1–7 card packets pulled top-to-bottom. User-controlled; any result is reproducible via pickup52. |
| Pickup 52 | `pickup52` | 225.58 bits nominal (manual) | Human-chosen ordering via interactive picker UI. Any ordering is intentionally reproducible. |

*\*Process entropy is the unpredictability each method **injects** — a conceptual property of the method, no longer computed in code (`calculateEntropy` was removed). What the app actually displays and stores (`entropy_bits`) is the **measured arrangement disorder** of the resulting deck — see the next section.*

---

## Arrangement Disorder

The disorder shown/stored for a deck is **measured from the actual arrangement**, not a per-method constant. Based on Bayer–Diaconis **rising sequences**: a rising sequence is a maximal set of consecutively-valued cards appearing in increasing position order.

- Sorted deck → 1 rising sequence; uniformly random → ~26; reversed → 52.
- Each riffle at most doubles the rising-sequence count, so an arrangement with `r` rising sequences needs ≥ ⌈log₂ r⌉ riffles to be reachable from sorted (Bayer & Diaconis 1992).
- **Disorder bits** = log₂( #{ arrangements at most this disordered } ) = log₂( Σ_{k<r} A(52,k) ), where `A` is the Eulerian number. Runs 0 bits (sorted) → log₂(52!) ≈ 225.58 bits (reversed).

Reference points: sorted = 0, one riffle (r=2) ≈ 52 bits, random (r≈26) ≈ 224.6, reversed = 225.58. Doubling rising sequences adds ~50 bits — consistent with the "~50 bits per riffle" used in `shallowReachability`.

Implemented in `src/lib/shuffle.ts`: `risingSequences`, `estimateDisorderBits` (cumulative Eulerian numbers precomputed at module load in double precision — exact integers are unnecessary for a log), `minRifflesToReach`. Computed in `doShuffle`/`doPickup52`, sent to the API as `entropy_bits` (column name unchanged), stored, and rendered in `ResultCard` (disorder bar + rising-sequence caption) and `HistoryFeed` (mini-bar). It does **not** affect duplicate classification, which uses `shuffle_type` + `shuffle_depth`.

---

## Duplicate Classification

Four states, driven by `isDuplicate` × `isTrivial`:

| `isDuplicate` | `isTrivial` | Label | Color | Counter |
|---|---|---|---|---|
| false | false | Never seen before | Emerald | — |
| false | true | Known ordering | Amber | — |
| true | true | Predictable repeat | Amber | `trivial_dupes` |
| true | false | ⚡ Extraordinary duplicate | Red | `dupes` |

**What makes a first-occurrence trivial (`!isDuplicate && isTrivial`):**
- Hash is in `known_orderings` (new deck, perfect riffle states ×1–×7 from new deck)
- Method does not determine triviality — a perfect riffle from a random base is NOT trivial

**What makes a duplicate trivial (`isDuplicate && isTrivial`):**
- Any of the above, OR
- `shuffle_type` is any operation (`perfectRiffle`, `cut`, `overhand`, `pickup52`) — DB check: `p_shuffle_type NOT IN ('cryptoRandom', 'naturalRiffle')`
- `shuffle_type = 'naturalRiffle'` AND `shuffle_depth < 7` — deck not yet randomized per Diaconis theorem

**Shuffle depth** (client-side, passed to API as `shuffle_depth`):
- Starts at 0 (new deck / any operation result)
- `cryptoRandom`: jumps to 7 (immediately fully random)
- `naturalRiffle`: increments by 1, capped at 7
- Any operation: resets to 0
- Mirrored into `mixDepth` state in `page.tsx` and surfaced live in the `MixingTracker` component (0–7 progress bar)
- Displayed as fun fact in `ResultCard` for shallow-riffle predictable repeats: `shallowReachability(depth)` = "~1 in 10^N of all orderings" where N = round(67.9 − depth × 15.05)

Confetti fires only for true (non-trivial) duplicates. Pattern confetti (suit blocks, royal flushes, etc.) fires separately.

---

## API Routes

### `POST /api/shuffle`
**Body:** `{ deck_hash, shuffle_type, deck_state, entropy_bits, shuffle_depth }` (`entropy_bits` carries measured arrangement disorder)  
**Returns:** `{ is_duplicate, is_trivial, known_name, total, unique, dupes, trivial_dupes, hash }`  
Uses service-role client to call `record_shuffle` RPC.

### `GET /api/stats`
**Returns:** `{ total, unique, dupes, trivial_dupes }`  
Reads `stats` table row id=1.

### `GET /api/history?limit=N`
**Returns:** Array of `{ id, shuffled_at, shuffle_type, deck_hash (16-char prefix), entropy_bits, is_duplicate }`  
`is_duplicate` is computed client-side by counting hash occurrences in the result window (not from DB flag).  
Max limit: 100.

### `POST /api/admin/seed-known`
Protected: requires `Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>`.  
Computes and upserts the 9 known orderings (new deck + 7 perfect-riffle states).

---

## Components

### `CardFan`
Deck visualizer. Two views:
- **Fan:** 7 cards shown with spring-animated fan layout (angles −28° to +37°), "+N" card for the rest
- **Grid:** All 52 cards in 8 rows (6-7-6-7-6-7-6-7 pattern). Cards in new-deck position are red-tinted.

Toggle between views via pill buttons.

### `ShuffleAnimation`
Shows 8 representative cards animating through method-specific phases during a shuffle. Each method has a `buildPhases()` returning `Pos[][]` (x, y, rotate per card per phase). Timing is defined in `TIMING` — phases fire via `setTimeout`. `animDuration(method)` returns the minimum wait time for the caller.  
No animation for `pickup52` (it has its own UI).

### `Pickup52Picker`
Full interactive card-ordering UI. User clicks cards in the order they want them in the deck. Two modes: **Face up** (see the cards) and **Face down** (random pick). Features: progress bar, undo last pick, reset all picks. Confirms when all 52 are picked.  
Layout: 8 rows matching `ROWS = [6,7,6,7,6,7,6,7]`.

### `ShuffleControls`
Two variants — `sidebar` (desktop, sticky left panel) and `inline` (mobile, scrollable pill row). Contains method selector, Shuffle button, Auto toggle, and Reset deck button. Description text updates per method.

### `StatsBar`
Four stat cards: Total shuffles, Unique orderings, True duplicates (red accent if > 0), Predictable repeats (amber accent if > 0). Shows coverage as `~X×10^Y%` of 52!. Skeleton loading state on first load.

### `HuntTracker`
Appears when the active method is `perfectRiffle` or when a streak is in progress. Shows **cycle position** (1–8) within the current 8-cycle: `pos = ((perfectRiffleCount - 1) % 8) + 1`. At position 8 the deck is back to the random base state. Starts a new cycle after 8, incrementing the displayed cycle number. Resets to hidden on any non-perfect-riffle shuffle (which sets `perfectRiffleCount` back to 0). Driven by `perfectRiffleCount` state in `page.tsx`; no localStorage persistence.

**8-cycle invariant:** 8 consecutive perfect riffles from any deck state always return to that exact state (2⁸ ≡ 1 mod 51). Positions 1–7 are distinct deterministic states; position 8 is the original again.

### `MixingTracker`
Live progress bar for **mixing depth** (0–7 riffles) toward Diaconis's 7-shuffle randomization threshold. Visible when the active method is `naturalRiffle`, or when a partial mix is in progress from prior riffles (`0 < mixDepth < 7`). Bar turns emerald at depth 7 ("fully randomized"). Driven by `mixDepth` state in `page.tsx`, which mirrors the `shuffleDepthRef` ref (the synchronous source of truth for shuffle logic). Because the persist-while-partial branch excludes 7, a `cryptoRandom` shuffle (which jumps depth to 7) only displays here while `naturalRiffle` remains the selected method; any operation resets depth to 0 and hides the tracker.

### `ResultCard`
Displays per-shuffle outcome: status banner (color + label from `statusConfig()`), memorable 3-word name (from `hashToName()`), expandable detail section with hash, disorder bar (measured arrangement disorder + rising-sequence caption), method, timestamp, and full 52-card grid. Copy button for name+hash.

### `HistoryFeed`
Global shuffle history, last 20. Subscribes to Supabase Realtime `postgres_changes` on the `shuffles` table — on INSERT, re-fetches `/api/history` rather than parsing the realtime payload (RLS prevents reading `deck_hash` from realtime events). Shows: time, method, disorder mini-bar (from stored `entropy_bits`), memorable name, unique/dupe badge.

### `ScienceDrawer`
Collapsible accordion with 7 science sections: Shannon Entropy, Birthday Paradox, Diaconis's 7-Shuffle Theorem, Rising Sequences (the arrangement-disorder measure), Quantum Resistance, Predictable Repeats, True Duplicates.

### `PerfectRiffleModal`
Modal that appears every 8th consecutive perfect riffle. Explains the 8-cycle group theory (2⁸ ≡ 1 mod 51, proven by S. Brent Morris). Shows the cycle: 2¹=2 · 2²=4 · … · 2⁸=1.

---

## Key Libraries

### `src/lib/shuffle.ts`
All shuffle logic:
- `newDeck()` — factory order: A–K of ♠, ♥, ♦, ♣
- `cryptoRandom`, `perfectRiffle`, `naturalRiffle`, `overhand`, `cut`, `pickup52` — the 6 methods
- `risingSequences(deck)` — Bayer–Diaconis rising-sequence count (1–52)
- `estimateDisorderBits(deck)` — measured arrangement disorder in bits (0 … ~225.58) via cumulative Eulerian numbers
- `minRifflesToReach(deck)` — ⌈log₂(risingSequences)⌉, min riffles to reach this arrangement from sorted
- `hashDeck(deck)` — async SHA-256 via `crypto.subtle.digest`
- `serializeDeck(deck)` — `AS,2H,3D,…` format (used as hash input and `deck_state`)
- `isNewDeck(deck)` — compares serialization against cached new-deck serial
- `findPatterns(deck)` — detects: longest sorted run, longest suit run, longest color run, notable patterns (suit block, color half, royal flush, straight flush, four of a kind)
- `SHUFFLE_DESCRIPTIONS` — display strings for each method
- Types: `ShuffleType`, `Card`, `Suit`, `Value`, `SortedRun`, `SuitRun`, `ColorRun`, `NotablePattern`, `ShufflePatterns`

### `src/lib/coiner.ts`
`hashToName(hash)` — converts a SHA-256 hex string to a deterministic 3-word memorable name (adjective-animal-place). Uses 3 hex chars (12 bits) per slot modulo list size. Lists: 128 adjectives × 128 animals × 128 places = 2.1M combinations.

### `src/lib/supabase.ts`
- `supabase` — browser client (anon/publishable key), used for Realtime subscriptions
- `createServiceClient()` — server-side client (service role key), used by API routes to bypass RLS

---

## UI / UX Details

- **Spacebar shortcut:** Triggers shuffle (or opens Pickup52Picker if method is pickup52). Bound in `page.tsx`.
- **Auto-shuffle:** Loops `doShuffle()` every 600ms. Uses `autoRef` to avoid stale closure.
- **Stats load:** On mount the page fetches fresh counts from `/api/stats` (live DB read) and shows a `StatsBar` skeleton until the response arrives. No client-side caching.
- **Realtime status:** `presence-check` channel on Supabase; drives the pulsing dot in the header.
- **Console easter egg:** Logs the full 52! number in red monospace on mount.
- **Perfect riffle streak:** Counter resets on any non-perfect-riffle shuffle. Modal fires at every multiple of 8.
- **Animation races API:** `doShuffle()` fires the API call and the animation simultaneously; awaits both before showing the result.

---

## Environment Variables

| Variable | Used by | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | browser | anon/publishable key (also accepts `NEXT_PUBLIC_SUPABASE_ANON_KEY`) |
| `SUPABASE_SERVICE_ROLE_KEY` | server only | bypasses RLS; never exposed to client |

See `.env.local.example` for the template.

---

## Deployment

- Vercel: `vercel.json` present (contents not shown but project is wired to Vercel).
- Run `POST /api/admin/seed-known` once after applying migration 002 to populate `known_orderings`.
- Enable Realtime on the `shuffles` table in Supabase dashboard before deploying.
- Apply migrations in order: 001 → 002 → 003.
