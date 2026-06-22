-- Migration 003: pickup52 duplicates are predictable repeats, not true duplicates
--
-- pickup52 represents a human-chosen ordering. A user who knows a previously
-- recorded ordering can intentionally reproduce it, making any duplicate
-- unfalsifiable as a genuine random collision.
--
-- Rule added: when a duplicate occurs AND shuffle_type = 'pickup52',
-- treat it as trivial (increment trivial_dupes, return is_trivial = true).
-- First-occurrence pickup52 shuffles are unaffected (still "Never seen before").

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
    -- pickup52 duplicates are also predictable: a human can intentionally
    -- reproduce any known ordering, so the duplicate cannot be verified as
    -- a genuine random collision.
    v_dupe_is_trivial := v_is_trivial OR (p_shuffle_type = 'pickup52');

    IF v_dupe_is_trivial THEN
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
      'is_trivial',     v_dupe_is_trivial,
      'known_name',     v_known_name,
      'total',          v_total,
      'dupes',          v_dupes,
      'trivial_dupes',  v_trivial_dupes
    );
END;
$$;
