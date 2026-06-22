-- Migration 005: fix over-broad trivial classification for perfectRiffle
--
-- Bug: v_is_trivial was set to true for ANY perfectRiffle shuffle, regardless
-- of the starting deck state. A perfect riffle applied to a random deck
-- produces a genuinely unique ordering — it is only "trivial/known" if the
-- resulting hash appears in known_orderings (the 8 states seeded from the
-- new-deck order). Flagging by shuffle_type alone caused first-occurrence
-- perfect riffles from random decks to show "Known ordering" incorrectly.
--
-- Fix: remove the `OR (p_shuffle_type = 'perfectRiffle')` branch.
-- Triviality is purely hash-based: if the result is in known_orderings it is
-- trivial; otherwise it is not, regardless of how it was produced.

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

  -- Trivial = hash is a pre-computed known ordering only.
  -- Method alone does not determine triviality.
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
