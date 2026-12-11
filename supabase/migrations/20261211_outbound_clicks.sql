-- Outbound link clicks (issue #53). Umami Cloud's API needs a paid plan, so
-- clicks are also written here and read by scripts/traffic-baseline.mjs.
-- Written by POST /api/track/click with the anon key; insert-only for anon.
CREATE TABLE IF NOT EXISTS outbound_clicks (
  id            BIGSERIAL PRIMARY KEY,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  event         TEXT NOT NULL CHECK (char_length(event) <= 64),
  tab           TEXT CHECK (char_length(tab) <= 64),
  provider      TEXT CHECK (char_length(provider) <= 128),
  item          TEXT CHECK (char_length(item) <= 256),
  is_affiliate  BOOLEAN NOT NULL DEFAULT false,
  path          TEXT CHECK (char_length(path) <= 512)
);

CREATE INDEX IF NOT EXISTS idx_outbound_clicks_event_time
  ON outbound_clicks (event, created_at);

ALTER TABLE outbound_clicks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_role_full_access" ON outbound_clicks;
CREATE POLICY "service_role_full_access"
  ON outbound_clicks FOR ALL
  USING (auth.role() = 'service_role');

-- Anon may insert but never read.
DROP POLICY IF EXISTS "anon_insert_only" ON outbound_clicks;
CREATE POLICY "anon_insert_only"
  ON outbound_clicks FOR INSERT
  WITH CHECK (true);
