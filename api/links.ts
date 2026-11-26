import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSessionUserId, sanitizeImageUrl, sanitizeUrl, verifyCsrfOrigin } from './_lib/auth.js';
import { getSql, mapLinkRow } from './_lib/db.js';
import { FREE_MAX_LINKS, getUserPlan } from './_lib/plan.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'PUT') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    if (!verifyCsrfOrigin(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked' });
    }

    const userId = getSessionUserId(req);
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { links } = (req.body || {}) as { links?: any[] };
    if (!Array.isArray(links)) {
      return res.status(400).json({ error: 'links array is required' });
    }

    const safeLinks = links.slice(0, 100);
    const sql = getSql();

    // Server-side Free vs Pro enforcement (cannot be bypassed from browser)
    const planInfo = await getUserPlan(sql, userId);
    const isPro = planInfo?.plan === 'pro';
    if (!isPro && safeLinks.length > FREE_MAX_LINKS) {
      return res.status(403).json({
        error: `Free plan is limited to ${FREE_MAX_LINKS} link. Redeem a Pro coupon to add more.`,
      });
    }

    // Preserve real server-side click counts for existing links owned by this user
    const existingRows = await sql`SELECT id, clicks FROM links WHERE user_id = ${userId}`;
    const existingClicks = new Map<string, number>();
    for (const r of existingRows) {
      existingClicks.set(String(r.id), Number(r.clicks || 0));
    }

    const keepIds: string[] = [];
    const saved = [];

    for (let i = 0; i < safeLinks.length; i++) {
      const l = safeLinks[i];
      const rawId = String(l.id || '').trim().slice(0, 80);
      let id = rawId || `lnk_${crypto.randomUUID()}`;
      // Prevent cross-user link ID collision (IDOR): only generate a new ID if another user owns rawId
      if (rawId && !existingClicks.has(rawId)) {
        const conflict = await sql`SELECT user_id FROM links WHERE id = ${rawId}`;
        if (conflict.length > 0 && conflict[0].user_id !== userId) {
          id = `lnk_${crypto.randomUUID()}`;
        }
      }
      keepIds.push(id);
      const clicks = existingClicks.get(id) ?? 0;

      const [row] = await sql`
        INSERT INTO links (
          id, user_id, title, url, platform, enabled, featured, thumbnail, schedule, clicks, sort_order
        )
        VALUES (
          ${id},
          ${userId},
          ${String(l.title || 'Untitled').slice(0, 120)},
          ${sanitizeUrl(l.url)},
          ${String(l.platform || 'link').slice(0, 30)},
          ${Boolean(l.enabled ?? true)},
          ${Boolean(l.featured ?? false)},
          ${l.thumbnail ? sanitizeImageUrl(l.thumbnail) : null},
          ${l.schedule ? JSON.stringify(l.schedule) : null}::jsonb,
          ${clicks},
          ${i}
        )
        ON CONFLICT (id) DO UPDATE SET
          title = EXCLUDED.title,
          url = EXCLUDED.url,
          platform = EXCLUDED.platform,
          enabled = EXCLUDED.enabled,
          featured = EXCLUDED.featured,
          thumbnail = EXCLUDED.thumbnail,
          schedule = EXCLUDED.schedule,
          sort_order = EXCLUDED.sort_order
        WHERE links.user_id = ${userId}
        RETURNING *
      `;
      if (row) saved.push(mapLinkRow(row));
    }

    if (keepIds.length === 0) {
      await sql`DELETE FROM links WHERE user_id = ${userId}`;
    } else {
      await sql`DELETE FROM links WHERE user_id = ${userId} AND NOT (id = ANY(${keepIds}))`;
    }

    return res.status(200).json({ links: saved });
  } catch (err: any) {
    console.error('[api/links]', err);
    return res.status(500).json({ error: 'Links service error' });
  }
}
