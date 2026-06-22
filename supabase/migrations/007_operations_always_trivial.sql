-- Migration 007: operations are never "extraordinary" duplicates
--
-- Design principle: the uniqueness thesis ("no shuffle has ever been repeated")
-- applies only to genuinely random shuffles: cryptoRandom and naturalRiffle.
-- Everything else is a card *operation* — deterministic or low-entropy enough
-- that a duplicate cannot be called extraordinary:
--
--   perfectRiffle  — fully deterministic 8-cycle
--   cut            — 33 possible outcomes from any fixed starting state
--   overhand       — user-controlled packet pull, reproducible via pickup52
--   pickup52       — explicit user-chosen ordering
--
-- A duplicate produced by any operation is always a "Predictable repeat",
-- regardless of how the original state was created.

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

  -- First-occurrence triviality: hash is a pre-computed known ordering only.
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
    -- Only cryptoRandom and naturalRiffle are true "shuffles" subject to the
    -- uniqueness thesis. perfectRiffle, cut, overhand, and pickup52 are
    -- operations — their duplicates are always predictable repeats.
    v_dupe_is_trivial := v_is_trivial
                      OR p_shuffle_type NOT IN ('cryptoRandom', 'naturalRiffle');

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
