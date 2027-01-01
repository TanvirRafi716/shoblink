-- Idempotent migration: create daily_views & daily_clicks counters and backfill
-- historical rows from page_views and click_events without dropping legacy tables.

CREATE TABLE IF NOT EXISTS daily_views (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day DATE NOT NULL,
  device TEXT NOT NULL DEFAULT 'Mobile',
  referrer TEXT NOT NULL DEFAULT 'Direct',
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day, device, referrer)
);

CREATE INDEX IF NOT EXISTS idx_daily_views_user_day ON daily_views (user_id, day DESC);

CREATE TABLE IF NOT EXISTS daily_clicks (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  link_id TEXT NOT NULL REFERENCES links(id) ON DELETE CASCADE,
  day DATE NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, link_id, day)
);

CREATE INDEX IF NOT EXISTS idx_daily_clicks_user_day ON daily_clicks (user_id, day DESC);

-- Backfill daily_views from existing page_views (if table exists)
DO $$
BEGIN
  IF to_regclass('public.page_views') IS NOT NULL THEN
    INSERT INTO daily_views (user_id, day, device, referrer, count)
    SELECT
      user_id,
      (viewed_at AT TIME ZONE 'UTC')::date AS day,
      COALESCE(NULLIF(device, ''), 'Mobile') AS device,
      COALESCE(NULLIF(referrer, ''), 'Direct') AS referrer,
      COUNT(*)::int AS count
    FROM page_views
    GROUP BY 1, 2, 3, 4
    ON CONFLICT (user_id, day, device, referrer)
    DO UPDATE SET count = GREATEST(daily_views.count, EXCLUDED.count);
  END IF;
END $$;

-- Backfill daily_clicks from existing click_events (if table exists)
DO $$
BEGIN
  IF to_regclass('public.click_events') IS NOT NULL THEN
    INSERT INTO daily_clicks (user_id, link_id, day, count)
    SELECT
      ce.user_id,
      ce.link_id,
      (ce.clicked_at AT TIME ZONE 'UTC')::date AS day,
      COUNT(*)::int AS count
    FROM click_events ce
    JOIN links l ON l.id = ce.link_id
    GROUP BY 1, 2, 3
    ON CONFLICT (user_id, link_id, day)
    DO UPDATE SET count = GREATEST(daily_clicks.count, EXCLUDED.count);
  END IF;
END $$;
