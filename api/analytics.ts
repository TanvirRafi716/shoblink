import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSessionUserId } from './_lib/auth.js';
import { getSql } from './_lib/db.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'GET') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const userId = getSessionUserId(req);
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const rawDays = Number(req.query.days || 30);
    const days = rawDays === 7 || rawDays === 90 ? rawDays : 30;
    const sql = getSql();

    // Total clicks from links table
    const [clickTotals] = await sql`
      SELECT COALESCE(SUM(clicks), 0)::int AS total_clicks
      FROM links
      WHERE user_id = ${userId}
    `;

    // Recent clicks joined with link titles
    const recentClickRows = await sql`
      SELECT ce.id, ce.clicked_at, l.title
      FROM click_events ce
      JOIN links l ON l.id = ce.link_id
      WHERE ce.user_id = ${userId}
      ORDER BY ce.clicked_at DESC
      LIMIT 8
    `;

    // Daily clicks in range
    const clickSeriesRows = await sql`
      SELECT TO_CHAR(DATE_TRUNC('day', clicked_at), 'YYYY-MM-DD') AS day, COUNT(*)::int AS cnt
      FROM click_events
      WHERE user_id = ${userId}
        AND clicked_at >= NOW() - (${days}::int * INTERVAL '1 day')
      GROUP BY 1
      ORDER BY 1 ASC
    `;

    // Page views (gracefully return zeros if page_views table hasn't been created yet)
    let totalViews = 0;
    let todayViews = 0;
    let viewSeriesRows: { day: string; cnt: number }[] = [];
    let deviceRows: { device: string; cnt: number }[] = [];
    let sourceRows: { referrer: string; cnt: number }[] = [];

    try {
      const [vt] = await sql`
        SELECT
          COUNT(*)::int AS total_views,
          COUNT(*) FILTER (WHERE viewed_at >= DATE_TRUNC('day', NOW()))::int AS today_views
        FROM page_views
        WHERE user_id = ${userId}
          AND viewed_at >= NOW() - (${days}::int * INTERVAL '1 day')
      `;
      totalViews = vt?.total_views ?? 0;
      todayViews = vt?.today_views ?? 0;

      viewSeriesRows = (await sql`
        SELECT TO_CHAR(DATE_TRUNC('day', viewed_at), 'YYYY-MM-DD') AS day, COUNT(*)::int AS cnt
        FROM page_views
        WHERE user_id = ${userId}
          AND viewed_at >= NOW() - (${days}::int * INTERVAL '1 day')
        GROUP BY 1
        ORDER BY 1 ASC
      `) as { day: string; cnt: number }[];

      deviceRows = (await sql`
        SELECT device, COUNT(*)::int AS cnt
        FROM page_views
        WHERE user_id = ${userId}
          AND viewed_at >= NOW() - (${days}::int * INTERVAL '1 day')
        GROUP BY device
      `) as { device: string; cnt: number }[];

      sourceRows = (await sql`
        SELECT referrer, COUNT(*)::int AS cnt
        FROM page_views
        WHERE user_id = ${userId}
          AND viewed_at >= NOW() - (${days}::int * INTERVAL '1 day')
        GROUP BY referrer
        ORDER BY cnt DESC
        LIMIT 5
      `) as { referrer: string; cnt: number }[];
    } catch {
      // page_views table not migrated yet; return 0 views gracefully
    }

    // Build contiguous daily series for the last `days` days
    const clicksByDay = new Map(clickSeriesRows.map((r: any) => [String(r.day), Number(r.cnt)]));
    const viewsByDay = new Map(viewSeriesRows.map((r) => [String(r.day), Number(r.cnt)]));
    const series = [];
    const now = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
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
      devices: deviceRows,
      sources: sourceRows,
    });
  } catch (err: any) {
    console.error('[api/analytics]', err);
    return res.status(500).json({ error: 'Analytics service error' });
  }
}
