import type { VercelRequest, VercelResponse } from '@vercel/node';
import { checkRateLimit, getClientIp, getSessionUserId, verifyCsrfOrigin } from './_lib/auth.js';
import { getSql } from './_lib/db.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function ensureSubscribersTable(sql: ReturnType<typeof getSql>) {
  await sql`
    CREATE TABLE IF NOT EXISTS subscribers (
      id BIGSERIAL PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      email TEXT NOT NULL,
      subscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (user_id, email)
    )
  `.catch(() => {});
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const sql = getSql();
    await ensureSubscribersTable(sql);

    // Public: visitor subscribes to a creator's email list
    if (req.method === 'POST') {
      if (!verifyCsrfOrigin(req)) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }
      const ip = getClientIp(req);
      if (!checkRateLimit(`sub:${ip}`, 15, 15 * 60 * 1000)) {
        return res.status(429).json({ error: 'Too many requests. Please try again later.' });
      }

      const body = (req.body || {}) as { username?: string; email?: string };
      const username = String(body.username || '').trim().toLowerCase().slice(0, 30);
      const email = String(body.email || '').trim().toLowerCase().slice(0, 160);

      if (!username || !EMAIL_RE.test(email)) {
        return res.status(400).json({ error: 'Please enter a valid email address' });
      }

      const [profileRow] = await sql`
        SELECT user_id, email_block FROM profiles
        WHERE LOWER(username) = ${username} AND published = TRUE
      `;
      if (!profileRow || !profileRow.email_block?.enabled) {
        return res.status(404).json({ error: 'Newsletter not available for this page' });
      }

      await sql`
        INSERT INTO subscribers (user_id, email)
        VALUES (${profileRow.user_id}, ${email})
        ON CONFLICT (user_id, email) DO NOTHING
      `;

      return res.status(200).json({ ok: true });
    }

    // Authenticated: creator lists their collected subscribers
    if (req.method === 'GET') {
      const userId = getSessionUserId(req);
      if (!userId) return res.status(401).json({ error: 'Unauthorized' });

      const rows = await sql`
        SELECT id, email, subscribed_at
        FROM subscribers
        WHERE user_id = ${userId}
        ORDER BY subscribed_at DESC
        LIMIT 500
      `;

      return res.status(200).json({
        subscribers: rows.map((r: any) => ({
          id: String(r.id),
          email: String(r.email),
          subscribedAt: r.subscribed_at,
        })),
      });
    }

    // Authenticated: creator removes a subscriber
    if (req.method === 'DELETE') {
      if (!verifyCsrfOrigin(req)) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }
      const userId = getSessionUserId(req);
      if (!userId) return res.status(401).json({ error: 'Unauthorized' });

      const id = String((req.body as { id?: string } | undefined)?.id || '').trim();
      if (!id) return res.status(400).json({ error: 'Subscriber id required' });

      await sql`DELETE FROM subscribers WHERE id = ${id} AND user_id = ${userId}`;
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err: any) {
    console.error('[api/subscribers]', err);
    return res.status(500).json({ error: 'Subscriber service error' });
  }
}
