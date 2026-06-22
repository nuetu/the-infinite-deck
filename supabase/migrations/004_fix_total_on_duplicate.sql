-- Migration 004: fix total counter not incrementing on duplicate shuffles
--
-- Bug: record_shuffle only incremented stats.total on first-occurrence inserts.
-- On the duplicate (unique_violation) path, only dupes or trivial_dupes was
-- incremented, leaving total unchanged. This caused:
--   unique = total - dupes - trivial_dupes
-- to decrease by 1 on every repeated shuffle, most visibly when spamming
-- perfectRiffle (which cycles through 8 known states and repeats them).
--
-- Fix: add total = total + 1 to both branches of the duplicate handler.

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

  v_is_trivial := (v_known_name IS NOT NULL)
               OR (p_shuffle_type = 'perfectRiffle');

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
    v_dupe_is_trivial := v_is_trivial OR (p_shuffle_type = 'pickup52');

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
