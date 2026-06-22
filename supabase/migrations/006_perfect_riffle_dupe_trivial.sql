-- Migration 006: perfect riffle duplicates are always trivial
--
-- A perfect riffle is a deterministic bijection: each deck state maps to
-- exactly one output state, and 8 consecutive perfect riffles always return
-- to the starting state (the 8-cycle). A duplicate produced by a perfect
-- riffle therefore cannot be a genuine random collision — it is always a
-- predictable cycle return.
--
-- Fix: add `OR (p_shuffle_type = 'perfectRiffle')` to v_dupe_is_trivial
-- (the duplicate-path classifier only). First-occurrence triviality remains
-- hash-based (known_orderings lookup) — unchanged from migration 005.

CREATE OR REPLACE FUNCTION record_shuffle(
  p_deck_hash    char(64),
  p_shuffle_type text,
  p_deck_state   text,
  p_entropy_bits numeric
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_known_name      text;
  v_is_trivial      boolean;
  v_dupe_is_trivial boolean;
  v_total           bigint;
  v_dupes           bigint;
  v_trivial_dupes   bigint;
BEGIN
  SELECT name INTO v_known_name
  FROM   known_orderings
  WHERE  deck_hash = p_deck_hash;

  -- First-occurrence triviality: hash-based only.
  v_is_trivial := (v_known_name IS NOT NULL);

  INSERT INTO shuffles (deck_hash, shuffle_type, deck_state, entropy_bits, is_trivial)
  VALUES (p_deck_hash, p_shuffle_type, p_deck_state, p_entropy_bits, v_is_trivial);

  -- ── first-ever occurrence ────────────────────────────────────────────────
  UPDATE stats
  SET    total = total + 1
  WHERE  id = 1
  RETURNING total, dupes, trivial_dupes
  INTO   v_total, v_dupes, v_trivial_dupes;

  RETURN json_build_object(
    'is_duplicate',   false,
    'is_trivial',     v_is_trivial,
    'known_name',     v_known_name,
    'total',          v_total,
    'dupes',          v_dupes,
    'trivial_dupes',  v_trivial_dupes
  );

EXCEPTION
  WHEN unique_violation THEN
    -- ── repeated occurrence ──────────────────────────────────────────────
    -- perfectRiffle duplicates are always a cycle return (never random).
    -- pickup52 duplicates are intentionally reproducible.
    -- Both are trivial regardless of the original hash classification.
    v_dupe_is_trivial := v_is_trivial
                      OR (p_shuffle_type = 'perfectRiffle')
                      OR (p_shuffle_type = 'pickup52');

    IF v_dupe_is_trivial THEN
      UPDATE stats
      SET    total         = total + 1,
             trivial_dupes = trivial_dupes + 1
      WHERE  id = 1
      RETURNING total, dupes, trivial_dupes
      INTO   v_total, v_dupes, v_trivial_dupes;
    ELSE
      UPDATE stats
      SET    total = total + 1,
             dupes = dupes + 1
      WHERE  id = 1
      RETURNING total, dupes, trivial_dupes
      INTO   v_total, v_dupes, v_trivial_dupes;
    END IF;

    RETURN json_build_object(
      'is_duplicate',   true,
      'is_trivial',     v_dupe_is_trivial,
      'known_name',     v_known_name,
      'total',          v_total,
      'dupes',          v_dupes,
      'trivial_dupes',  v_trivial_dupes
    );
END;
$$;
