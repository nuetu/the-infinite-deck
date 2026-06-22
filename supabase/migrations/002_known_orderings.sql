-- Migration 002: classify trivial (predictable) vs genuine duplicates

-- ── schema additions ────────────────────────────────────────────────────────

-- Track which duplicates are predictable
ALTER TABLE shuffles ADD COLUMN IF NOT EXISTS is_trivial boolean NOT NULL DEFAULT false;

-- Separate counter for predictable repeats (doesn't inflate the "true dupe" count)
ALTER TABLE stats ADD COLUMN IF NOT EXISTS trivial_dupes bigint NOT NULL DEFAULT 0;

-- Pre-computed well-known deck orderings (new deck + perfect-riffle cycle, etc.)
CREATE TABLE IF NOT EXISTS known_orderings (
  deck_hash   char(64) PRIMARY KEY,
  name        text NOT NULL,
  description text
);

ALTER TABLE known_orderings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow public select on known_orderings"
  ON known_orderings FOR SELECT USING (true);
CREATE POLICY "allow service insert on known_orderings"
  ON known_orderings FOR INSERT WITH CHECK (true);

-- ── updated atomic function ─────────────────────────────────────────────────
-- A shuffle is "trivial" when:
--   1. its deck_hash appears in known_orderings  (pre-computed deterministic states), OR
--   2. its shuffle_type is 'perfectRiffle'       (deterministic by construction)
--
-- Trivial duplicates increment trivial_dupes, not dupes.
-- True (non-trivial) duplicates still increment dupes.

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
  v_known_name    text;
  v_is_trivial    boolean;
  v_total         bigint;
  v_dupes         bigint;
  v_trivial_dupes bigint;
BEGIN
  -- Is this a pre-computed known ordering?
  SELECT name INTO v_known_name
  FROM   known_orderings
  WHERE  deck_hash = p_deck_hash;

  -- Trivial = known ordering OR deterministic shuffle method
  v_is_trivial := (v_known_name IS NOT NULL)
               OR (p_shuffle_type = 'perfectRiffle');

  -- Attempt insert (will raise unique_violation on duplicate)
  INSERT INTO shuffles (deck_hash, shuffle_type, deck_state, entropy_bits, is_trivial)
  VALUES (p_deck_hash, p_shuffle_type, p_deck_state, p_entropy_bits, v_is_trivial);

  -- ── first-ever occurrence ──────────────────────────────────────────────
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
    -- ── repeated occurrence ────────────────────────────────────────────
    IF v_is_trivial THEN
      UPDATE stats
      SET    trivial_dupes = trivial_dupes + 1
      WHERE  id = 1
      RETURNING total, dupes, trivial_dupes
      INTO   v_total, v_dupes, v_trivial_dupes;
    ELSE
      UPDATE stats
      SET    dupes = dupes + 1
      WHERE  id = 1
      RETURNING total, dupes, trivial_dupes
      INTO   v_total, v_dupes, v_trivial_dupes;
    END IF;

    RETURN json_build_object(
      'is_duplicate',   true,
      'is_trivial',     v_is_trivial,
      'known_name',     v_known_name,
      'total',          v_total,
      'dupes',          v_dupes,
      'trivial_dupes',  v_trivial_dupes
    );
END;
$$;
