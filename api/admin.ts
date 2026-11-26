import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  checkRateLimit,
  clearAdminUnlockCookie,
  getClientIp,
  getSessionUserId,
  setAdminUnlockCookie,
  verifyAdminPin,
  verifyAdminUnlock,
  verifyCsrfOrigin,
} from './_lib/auth.js';
import { getSql } from './_lib/db.js';
import { ensurePlanTables, getUserPlan } from './_lib/plan.js';

function generateCouponCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let part1 = '';
  let part2 = '';
  for (let i = 0; i < 4; i++) {
    part1 += alphabet[bytes[i] % alphabet.length];
    part2 += alphabet[bytes[i + 4] % alphabet.length];
  }
  return `SHOB-${part1}-${part2}`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`admin:${ip}`, 60, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many requests' });
    }

    const userId = getSessionUserId(req);
    if (!userId) return res.status(403).json({ error: 'Forbidden' });

    const sql = getSql();
    await ensurePlanTables(sql);
    const planInfo = await getUserPlan(sql, userId);

    // Strictly verify server-side that logged-in user matches ADMIN_EMAIL env var
    if (!planInfo || !planInfo.isAdmin) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    // Handle 2FA Admin Vault unlock / lock before checking unlock cookie
    if (req.method === 'POST') {
      if (!verifyCsrfOrigin(req)) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }
      const preBody = (req.body || {}) as { action?: string; pin?: string };

      if (preBody.action === 'lock') {
        clearAdminUnlockCookie(res);
        return res.status(200).json({ ok: true, locked: true });
      }

      if (preBody.action === 'unlock') {
        // Strict brute-force protection: max 5 PIN attempts per 15 minutes
        if (!checkRateLimit(`admin-pin:${ip}`, 5, 15 * 60 * 1000)) {
          return res.status(429).json({ error: 'Too many failed passcode attempts. Wait 15 minutes.' });
        }
        if (!(process.env.ADMIN_PIN || '').trim()) {
          return res.status(503).json({ error: 'ADMIN_PIN is not configured on the server.' });
        }
        const pin = String(preBody.pin || '').trim();
        if (!verifyAdminPin(pin)) {
          return res.status(401).json({ error: 'Invalid admin passcode', locked: true });
        }
        setAdminUnlockCookie(res, userId);
        return res.status(200).json({ ok: true, unlocked: true });
      }
    }

    // Layer 2 security: require separate 2-hour HttpOnly Admin Vault unlock cookie
    if (!verifyAdminUnlock(req, userId)) {
      return res.status(401).json({ error: 'Admin vault is locked', locked: true });
    }

    if (req.method === 'GET') {
      const coupons = await sql`
        SELECT code, duration_days, max_uses, used_count, active, note, created_at
        FROM coupons
        ORDER BY created_at DESC
        LIMIT 200
      `;

      const redemptions = await sql`
        SELECT r.id, r.code, r.redeemed_at, u.email, p.username
        FROM coupon_redemptions r
        JOIN users u ON u.id = r.user_id
        LEFT JOIN profiles p ON p.user_id = r.user_id
        ORDER BY r.redeemed_at DESC
        LIMIT 50
      `;

      const [counts] = await sql`
        SELECT
          COUNT(*)::int AS total_users,
          COUNT(*) FILTER (WHERE plan = 'pro')::int AS pro_users
        FROM users
      `;

      return res.status(200).json({
        stats: {
          totalUsers: Number(counts?.total_users ?? 0),
          proUsers: Number(counts?.pro_users ?? 0),
        },
        coupons: coupons.map((c: any) => ({
          code: c.code,
          durationDays: c.duration_days === null ? null : Number(c.duration_days),
          maxUses: Number(c.max_uses),
          usedCount: Number(c.used_count),
          active: Boolean(c.active),
          note: String(c.note || ''),
          createdAt: c.created_at,
        })),
        redemptions: redemptions.map((r: any) => ({
          id: String(r.id),
          code: r.code,
          email: r.email,
          username: r.username || '',
          redeemedAt: r.redeemed_at,
        })),
      });
    }

    if (req.method === 'POST') {
      if (!verifyCsrfOrigin(req)) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }

      const body = (req.body || {}) as {
        action?: string;
        code?: string;
        durationDays?: number | null;
        maxUses?: number;
        note?: string;
        active?: boolean;
      };

      if (body.action === 'create') {
        const custom = String(body.code || '')
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9_-]/g, '')
          .slice(0, 32);
        const code = custom.length >= 4 ? custom : generateCouponCode();
        const durationDays =
          body.durationDays === null || body.durationDays === undefined || Number(body.durationDays) <= 0
            ? null
            : Math.min(3650, Math.max(1, Math.floor(Number(body.durationDays))));
        const maxUses = Math.min(1000, Math.max(1, Math.floor(Number(body.maxUses) || 1)));
        const note = String(body.note || '').trim().slice(0, 120);

        const existing = await sql`SELECT code FROM coupons WHERE code = ${code}`;
        if (existing.length > 0) {
          return res.status(409).json({ error: 'Coupon code already exists' });
        }

        const [created] = await sql`
          INSERT INTO coupons (code, duration_days, max_uses, note)
          VALUES (${code}, ${durationDays}, ${maxUses}, ${note})
          RETURNING code, duration_days, max_uses, used_count, active, note, created_at
        `;

        return res.status(201).json({
          coupon: {
            code: created.code,
            durationDays: created.duration_days === null ? null : Number(created.duration_days),
            maxUses: Number(created.max_uses),
            usedCount: Number(created.used_count),
            active: Boolean(created.active),
            note: String(created.note || ''),
            createdAt: created.created_at,
          },
        });
      }

      if (body.action === 'toggle') {
        const code = String(body.code || '').trim().toUpperCase().slice(0, 40);
        if (!code) return res.status(400).json({ error: 'code required' });
        await sql`UPDATE coupons SET active = ${Boolean(body.active)} WHERE code = ${code}`;
        return res.status(200).json({ ok: true });
      }

      if (body.action === 'delete') {
        const code = String(body.code || '').trim().toUpperCase().slice(0, 40);
        if (!code) return res.status(400).json({ error: 'code required' });
        await sql`DELETE FROM coupons WHERE code = ${code}`;
        return res.status(200).json({ ok: true });
      }

      return res.status(400).json({ error: 'Unknown action' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err: any) {
    console.error('[api/admin]', err);
    return res.status(500).json({ error: 'Admin service error' });
  }
}
