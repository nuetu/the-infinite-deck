# The Infinite Deck

A card shuffle tracker that records every shuffle and detects duplicates.
52! ≈ 8×10⁶⁷ possible orderings means every shuffle has almost certainly never existed before.

## Setup

### 1. Clone and install

```bash
git clone <your-repo>
cd the-infinite-deck
npm install
```

### 2. Supabase

1. Create a new [Supabase](https://supabase.com) project
2. Run the migration: copy `supabase/migrations/001_initial.sql` into the Supabase SQL editor and execute it
3. Enable Realtime for the `shuffles` table: Supabase dashboard → Database → Replication → `shuffles`

### 3. Environment variables

Copy `.env.local.example` to `.env.local` and fill in your Supabase credentials:

```bash
cp .env.local.example .env.local
```

| Variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API → `anon` key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API → `service_role` key |

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Deploy to Vercel

```bash
npx vercel --prod
```

Add the three environment variables in the Vercel dashboard under Project → Settings → Environment Variables.

## Architecture

- **Next.js 14** (App Router) — frontend + API routes
- **Supabase** — Postgres with atomic `record_shuffle` RPC + Realtime subscriptions
- **Tailwind CSS** — dark-mode-first styling
- **framer-motion** — card fan animations
- **canvas-confetti** — duplicate celebration

## The atomic function

`record_shuffle` is a single Postgres transaction that:
1. Tries to INSERT the deck hash (UNIQUE constraint)
2. On success → increments `stats.total`, returns `is_duplicate: false`
3. On `unique_violation` → increments `stats.dupes`, returns `is_duplicate: true`

This prevents race conditions under concurrent load.

## Shuffle methods

| Method | Entropy | Notes |
|---|---|---|
| cryptoRandom | ~225.6 bits | Fisher-Yates + `crypto.getRandomValues()` |
| pickup52 | ~225.6 bits | Fisher-Yates + `Math.random()` (weaker PRNG) |
| naturalRiffle | ~40–60 bits | Random split 18–34, burst interleave |
| overhand | ~20–35 bits | 5–10 passes of 1–7 card packets |
| cut | ~5 bits | Single cut at position 10–42 |
| perfectRiffle | 0 bits | Deterministic — cycles every 8 shuffles |
