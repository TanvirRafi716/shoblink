import type { VercelRequest, VercelResponse } from '@vercel/node';
import { checkRateLimit, getClientIp } from './_lib/auth.js';
import { ensureDailyAnalyticsTables } from './_lib/analytics.js';
import { getSql } from './_lib/db.js';

const RECENT_CLICK_RETENTION = 25;

function detectDevice(ua: string): 'Mobile' | 'Tablet' | 'Desktop' {
  const s = ua.toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(s)) return 'Tablet';
  if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/.test(s)) return 'Mobile';
  return 'Desktop';
}

function detectReferrer(ref: string, requestHost: string): string {
  const raw = ref.trim();
  if (!raw) return 'Direct';
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase();
    const ownHost = requestHost.split(':')[0].toLowerCase();
    if (
      host === ownHost ||
      host === 'shoblink.me' ||
      host === 'www.shoblink.me' ||
      host === 'localhost' ||
      host === '127.0.0.1'
    ) {
      return 'Direct';
    }
  } catch {
    // Non-URL referrer string; fall through to keyword matching
  }
  const s = raw.toLowerCase();
  if (s.includes('instagram')) return 'Instagram';
  if (s.includes('youtube') || s.includes('youtu.be')) return 'YouTube';
  if (s.includes('tiktok')) return 'TikTok';
  if (s.includes('twitter') || s.includes('t.co') || s.includes('x.com')) return 'X';
  if (s.includes('facebook') || s.includes('fb.')) return 'Facebook';
  if (s.includes('linkedin')) return 'LinkedIn';
  return 'Other';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    res.setHeader('Cache-Control', 'no-store');

    const ip = getClientIp(req);
    if (!checkRateLimit(`click:${ip}`, 90, 60 * 1000)) {
      return res.status(429).json({ error: 'Too many requests' });
    }

    const body = (req.body || {}) as {
      type?: string;
      username?: string;
      linkId?: string;
      referrer?: string;
    };
    const sql = getSql();
    await ensureDailyAnalyticsTables(sql);

    // Track a public page view using daily aggregated counters
    if (body.type === 'view' && body.username) {
      const cleanHandle = String(body.username).trim().toLowerCase();
      if (cleanHandle.length < 2 || cleanHandle.length > 30 || !/^[a-z0-9_.-]+$/.test(cleanHandle)) {
        return res.status(404).json({ error: 'Profile not found' });
      }

      const [profileRow] = await sql`
        SELECT user_id FROM profiles WHERE LOWER(username) = ${cleanHandle}
      `;
      if (!profileRow) return res.status(404).json({ error: 'Profile not found' });

      const ua = String(req.headers['user-agent'] || '');
      const rawRef =
        typeof body.referrer === 'string'
          ? body.referrer
          : String(req.headers['referer'] || '');
      const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '');
      const device = detectDevice(ua);
      const referrer = detectReferrer(rawRef, reqHost);

      await sql`
        INSERT INTO daily_views (user_id, day, device, referrer, count)
        VALUES (${profileRow.user_id}, CURRENT_DATE, ${device}, ${referrer}, 1)
        ON CONFLICT (user_id, day, device, referrer)
        DO UPDATE SET count = daily_views.count + 1
      `;
      return res.status(200).json({ ok: true });
    }

    // Track a link click
    const cleanId = String(body.linkId || '').trim().slice(0, 80);
    if (!cleanId) return res.status(400).json({ error: 'linkId is required' });

    const [updated] = await sql`
      UPDATE links
      SET clicks = clicks + 1
      WHERE id = ${cleanId} AND enabled = TRUE
      RETURNING id, user_id, clicks
    `;

    if (!updated) return res.status(404).json({ error: 'Link not found' });

    // Upsert daily click counter
    await sql`
      INSERT INTO daily_clicks (user_id, link_id, day, count)
      VALUES (${updated.user_id}, ${updated.id}, CURRENT_DATE, 1)
      ON CONFLICT (user_id, link_id, day)
      DO UPDATE SET count = daily_clicks.count + 1
    `;

    // Record individual timestamp for recentActivity (last 8 shown) and prune older rows
    await sql`
      INSERT INTO click_events (link_id, user_id)
      VALUES (${updated.id}, ${updated.user_id})
    `;
    await sql`
      DELETE FROM click_events
      WHERE user_id = ${updated.user_id}
        AND id NOT IN (
          SELECT id FROM click_events
          WHERE user_id = ${updated.user_id}
          ORDER BY clicked_at DESC, id DESC
          LIMIT ${RECENT_CLICK_RETENTION}
        )
    `;

    return res.status(200).json({ ok: true, clicks: updated.clicks });
  } catch (err: any) {
    console.error('[api/click]', err);
    return res.status(500).json({ error: 'Tracking error' });
  }
}
