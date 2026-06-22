-- The Infinite Deck — initial schema

CREATE TABLE shuffles (
  id          bigserial PRIMARY KEY,
  deck_hash   char(64) UNIQUE NOT NULL,
  shuffled_at timestamptz DEFAULT now(),
  shuffle_type text NOT NULL,
  deck_state  text NOT NULL,
  entropy_bits numeric(6,2)
);

CREATE INDEX ON shuffles (deck_hash);

CREATE TABLE stats (
  id    int PRIMARY KEY DEFAULT 1,
  total bigint DEFAULT 0,
  dupes bigint DEFAULT 0
);

INSERT INTO stats VALUES (1, 0, 0);

-- Row Level Security
ALTER TABLE shuffles ENABLE ROW LEVEL SECURITY;
ALTER TABLE stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "allow public select on shuffles" ON shuffles FOR SELECT USING (true);
CREATE POLICY "allow public insert on shuffles" ON shuffles FOR INSERT WITH CHECK (true);
CREATE POLICY "allow public select on stats"    ON stats    FOR SELECT USING (true);
CREATE POLICY "allow public insert on stats"    ON stats    FOR INSERT WITH CHECK (true);
CREATE POLICY "allow public update on stats"    ON stats    FOR UPDATE USING (true);

-- Enable realtime for the shuffles table
ALTER PUBLICATION supabase_realtime ADD TABLE shuffles;

-- Atomic record_shuffle function
-- Returns { is_duplicate, total, dupes }
CREATE OR REPLACE FUNCTION record_shuffle(
  p_deck_hash   char(64),
  p_shuffle_type text,
  p_deck_state  text,
  p_entropy_bits numeric
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_is_duplicate boolean;
  v_total        bigint;
  v_dupes        bigint;
BEGIN
  -- Try inserting the shuffle row
  INSERT INTO shuffles (deck_hash, shuffle_type, deck_state, entropy_bits)
  VALUES (p_deck_hash, p_shuffle_type, p_deck_state, p_entropy_bits);

  -- Successful insert → not a duplicate
  v_is_duplicate := false;

  UPDATE stats
  SET total = total + 1
  WHERE id = 1
  RETURNING total, dupes INTO v_total, v_dupes;

  RETURN json_build_object(
    'is_duplicate', v_is_duplicate,
    'total',        v_total,
    'dupes',        v_dupes
  );

EXCEPTION
  WHEN unique_violation THEN
    -- Hash already exists → duplicate
    v_is_duplicate := true;

    UPDATE stats
    SET dupes = dupes + 1
    WHERE id = 1
    RETURNING total, dupes INTO v_total, v_dupes;

    RETURN json_build_object(
      'is_duplicate', v_is_duplicate,
      'total',        v_total,
      'dupes',        v_dupes
    );
END;
$$;
