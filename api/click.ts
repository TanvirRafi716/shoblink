import type { VercelRequest, VercelResponse } from '@vercel/node';
import { checkRateLimit, getClientIp } from './_lib/auth.js';
import { getSql } from './_lib/db.js';

function detectDevice(ua: string): 'Mobile' | 'Tablet' | 'Desktop' {
  const s = ua.toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(s)) return 'Tablet';
  if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/.test(s)) return 'Mobile';
  return 'Desktop';
}

function detectReferrer(ref: string): string {
  const s = ref.toLowerCase();
  if (!s) return 'Direct';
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

    const ip = getClientIp(req);
    if (!checkRateLimit(`click:${ip}`, 90, 60 * 1000)) {
      return res.status(429).json({ error: 'Too many requests' });
    }

    const body = (req.body || {}) as { type?: string; username?: string; linkId?: string };
    const sql = getSql();

    // Track a public page view (works for both visitors and owner testing)
    if (body.type === 'view' && body.username) {
      const cleanHandle = String(body.username).trim().toLowerCase().slice(0, 30);
      const [profileRow] = await sql`
        SELECT user_id FROM profiles WHERE LOWER(username) = ${cleanHandle}
      `;
      if (!profileRow) return res.status(404).json({ error: 'Profile not found' });

      await sql`
        CREATE TABLE IF NOT EXISTS page_views (
          id BIGSERIAL PRIMARY KEY,
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          device TEXT NOT NULL DEFAULT 'Mobile',
          referrer TEXT NOT NULL DEFAULT 'Direct',
          viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      const ua = String(req.headers['user-agent'] || '');
      const ref = String(req.headers['referer'] || '');
      await sql`
        INSERT INTO page_views (user_id, device, referrer)
        VALUES (${profileRow.user_id}, ${detectDevice(ua)}, ${detectReferrer(ref)})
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

    await sql`
      INSERT INTO click_events (link_id, user_id)
      VALUES (${updated.id}, ${updated.user_id})
    `;

    return res.status(200).json({ ok: true, clicks: updated.clicks });
  } catch (err: any) {
    console.error('[api/click]', err);
    return res.status(500).json({ error: 'Tracking error' });
  }
}
