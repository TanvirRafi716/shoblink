import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSessionUserId } from './_lib/auth.js';
import { ensureDailyAnalyticsTables } from './_lib/analytics.js';
import { getSql } from './_lib/db.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'GET') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    res.setHeader('Cache-Control', 'private, no-store');

    const userId = getSessionUserId(req);
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const rawDays = Number(req.query.days || 30);
    const days = rawDays === 7 || rawDays === 90 ? rawDays : 30;
    const lookbackDays = days - 1;
    const sql = getSql();
    await ensureDailyAnalyticsTables(sql);

    // Total all-time clicks from links table
    const [clickTotals] = await sql`
      SELECT COALESCE(SUM(clicks), 0)::int AS total_clicks
      FROM links
      WHERE user_id = ${userId}
    `;

    // Recent clicks joined with link titles (individual timestamps)
    const recentClickRows = await sql`
      SELECT ce.id, ce.clicked_at, l.title
      FROM click_events ce
      JOIN links l ON l.id = ce.link_id
      WHERE ce.user_id = ${userId}
      ORDER BY ce.clicked_at DESC
      LIMIT 8
    `;

    // Daily clicks in range from daily_clicks counter table
    const clickSeriesRows = await sql`
      SELECT TO_CHAR(day, 'YYYY-MM-DD') AS day, SUM(count)::int AS cnt
      FROM daily_clicks
      WHERE user_id = ${userId}
        AND day >= CURRENT_DATE - ${lookbackDays}::int
      GROUP BY day
      ORDER BY day ASC
    `;

    // Daily page views, devices, and sources from daily_views counter table
    const [vt] = await sql`
      SELECT
        COALESCE(SUM(count), 0)::int AS total_views,
        COALESCE(SUM(count) FILTER (WHERE day = CURRENT_DATE), 0)::int AS today_views
      FROM daily_views
      WHERE user_id = ${userId}
        AND day >= CURRENT_DATE - ${lookbackDays}::int
    `;
    const totalViews = Number(vt?.total_views ?? 0);
    const todayViews = Number(vt?.today_views ?? 0);

    const viewSeriesRows = (await sql`
      SELECT TO_CHAR(day, 'YYYY-MM-DD') AS day, SUM(count)::int AS cnt
      FROM daily_views
      WHERE user_id = ${userId}
        AND day >= CURRENT_DATE - ${lookbackDays}::int
      GROUP BY day
      ORDER BY day ASC
    `) as { day: string; cnt: number }[];

    const deviceRows = (await sql`
      SELECT device, SUM(count)::int AS cnt
      FROM daily_views
      WHERE user_id = ${userId}
        AND day >= CURRENT_DATE - ${lookbackDays}::int
      GROUP BY device
    `) as { device: string; cnt: number }[];

    const sourceRows = (await sql`
      SELECT referrer, SUM(count)::int AS cnt
      FROM daily_views
      WHERE user_id = ${userId}
        AND day >= CURRENT_DATE - ${lookbackDays}::int
      GROUP BY referrer
      ORDER BY cnt DESC
      LIMIT 5
    `) as { referrer: string; cnt: number }[];

    // Build contiguous daily series for the last `days` UTC calendar days
    const clicksByDay = new Map(clickSeriesRows.map((r: any) => [String(r.day), Number(r.cnt)]));
    const viewsByDay = new Map(viewSeriesRows.map((r) => [String(r.day), Number(r.cnt)]));
    const series = [];
    const now = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
      const views = viewsByDay.get(iso) ?? 0;
      const clicks = clicksByDay.get(iso) ?? 0;
      series.push({
        label,
        views,
        clicks,
        visitors: views,
      });
    }

    const totalClicks = Number(clickTotals?.total_clicks ?? 0);
    const periodClicks = series.reduce((acc, s) => acc + s.clicks, 0);
    const ctr = totalViews > 0 ? Number(((periodClicks / totalViews) * 100).toFixed(1)) : 0;

    return res.status(200).json({
      totalViews,
      todayViews,
      totalClicks,
      periodClicks,
      ctr,
      series,
      recentActivity: recentClickRows.map((r: any) => ({
        id: String(r.id),
        title: String(r.title),
        clickedAt: String(r.clicked_at),
      })),
      devices: deviceRows.map((r) => ({ device: String(r.device), cnt: Number(r.cnt) })),
      sources: sourceRows.map((r) => ({ referrer: String(r.referrer), cnt: Number(r.cnt) })),
    });
  } catch (err: any) {
    console.error('[api/analytics]', err);
    return res.status(500).json({ error: 'Analytics service error' });
  }
}
