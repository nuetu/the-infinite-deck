-- Migration 008: shallow naturalRiffle duplicates are predictable, not extraordinary
--
-- The Diaconis theorem: 7 riffle shuffles are needed to fully randomize a
-- standard deck. Fewer than 7 riffles from a deterministic starting point
-- leaves the deck structured — a duplicate at that depth is statistically
-- expected, not a cosmic coincidence.
--
-- The client tracks shuffle_depth = number of genuine shuffles (naturalRiffle
-- or cryptoRandom) since the last known/deterministic state. cryptoRandom
-- always produces depth 7 (immediately fully random). Operations reset depth
-- to 0. naturalRiffle increments depth by 1, capped at 7.
--
-- Rule: naturalRiffle duplicate with depth 1–6 → trivial (Predictable repeat)
--       naturalRiffle duplicate with depth 7    → potential Extraordinary
--       cryptoRandom duplicate (any depth)      → always Extraordinary

CREATE OR REPLACE FUNCTION record_shuffle(
  p_deck_hash     char(64),
  p_shuffle_type  text,
  p_deck_state    text,
  p_entropy_bits  numeric,
  p_shuffle_depth integer DEFAULT 7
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
    -- Operations are never extraordinary (migration 007).
    -- naturalRiffle at depth < 7 from a deterministic base is also not
    -- extraordinary — the deck hasn't been fully randomized yet.
    -- Only cryptoRandom and naturalRiffle at depth 7 can be truly extraordinary.
    v_dupe_is_trivial := v_is_trivial
                      OR p_shuffle_type NOT IN ('cryptoRandom', 'naturalRiffle')
                      OR (p_shuffle_type = 'naturalRiffle' AND p_shuffle_depth < 7);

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
