import type { NeonQueryFunction } from '@neondatabase/serverless';

let initPromise: Promise<void> | null = null;

/**
 * Ensures daily_views & daily_clicks exist and are backfilled from legacy
 * page_views / click_events. Runs at most once per serverless instance cold
 * start and skips DDL completely once the tables already exist.
 */
export function ensureDailyAnalyticsTables(sql: NeonQueryFunction<false, false>): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const [check] = await sql`
        SELECT
          to_regclass('public.daily_views') IS NOT NULL AS has_views,
          to_regclass('public.daily_clicks') IS NOT NULL AS has_clicks
      `;
      if (check?.has_views && check?.has_clicks) return;

      await sql`
        CREATE TABLE IF NOT EXISTS daily_views (
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          day DATE NOT NULL,
          device TEXT NOT NULL DEFAULT 'Mobile',
          referrer TEXT NOT NULL DEFAULT 'Direct',
          count INTEGER NOT NULL DEFAULT 0,
          PRIMARY KEY (user_id, day, device, referrer)
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_daily_views_user_day ON daily_views (user_id, day DESC)
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS daily_clicks (
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          link_id TEXT NOT NULL REFERENCES links(id) ON DELETE CASCADE,
          day DATE NOT NULL,
          count INTEGER NOT NULL DEFAULT 0,
          PRIMARY KEY (user_id, link_id, day)
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_daily_clicks_user_day ON daily_clicks (user_id, day DESC)
      `;

      // Backfill historical page_views if the legacy table exists
      const [legacy] = await sql`
        SELECT
          to_regclass('public.page_views') IS NOT NULL AS has_legacy_views,
          to_regclass('public.click_events') IS NOT NULL AS has_legacy_clicks
      `;

      if (legacy?.has_legacy_views) {
        await sql`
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
          DO UPDATE SET count = GREATEST(daily_views.count, EXCLUDED.count)
        `;
      }

      if (legacy?.has_legacy_clicks) {
        await sql`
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
          DO UPDATE SET count = GREATEST(daily_clicks.count, EXCLUDED.count)
        `;
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}
