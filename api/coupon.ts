import type { VercelRequest, VercelResponse } from '@vercel/node';
import { checkRateLimit, getClientIp, getSessionUserId, verifyCsrfOrigin } from './_lib/auth.js';
import { getSql } from './_lib/db.js';
import { ensurePlanTables, getUserPlan } from './_lib/plan.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    if (!verifyCsrfOrigin(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked' });
    }

    const userId = getSessionUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'Please log in first to redeem a coupon' });
    }

    // Strict rate limit (8 attempts per 15 min per IP + per user) to prevent coupon brute-forcing
    const ip = getClientIp(req);
    if (
      !checkRateLimit(`coupon:ip:${ip}`, 8, 15 * 60 * 1000) ||
      !checkRateLimit(`coupon:uid:${userId}`, 8, 15 * 60 * 1000)
    ) {
      return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
    }

    const rawCode = String((req.body as { code?: string } | undefined)?.code || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 40);

    if (rawCode.length < 4) {
      return res.status(400).json({ error: 'Enter a valid coupon code' });
    }

    const sql = getSql();
    await ensurePlanTables(sql);

    // Atomic conditional update prevents race-condition double redemption
    const [redeemed] = await sql`
      UPDATE coupons
      SET used_count = used_count + 1
      WHERE code = ${rawCode}
        AND active = TRUE
        AND used_count < max_uses
        AND NOT EXISTS (
          SELECT 1 FROM coupon_redemptions WHERE code = ${rawCode} AND user_id = ${userId}
        )
      RETURNING code, duration_days
    `;

    if (!redeemed) {
      // Check generic failure without leaking sensitive details
      const [already] = await sql`
        SELECT 1 FROM coupon_redemptions WHERE code = ${rawCode} AND user_id = ${userId}
      `;
      if (already) {
        return res.status(409).json({ error: 'You have already redeemed this coupon code' });
      }
      return res.status(400).json({ error: 'Invalid, expired, or already used coupon code' });
    }

    await sql`
      INSERT INTO coupon_redemptions (code, user_id)
      VALUES (${rawCode}, ${userId})
    `;

    const durationDays = redeemed.duration_days === null ? null : Number(redeemed.duration_days);

    if (durationDays === null || durationDays <= 0) {
      // Lifetime Pro
      await sql`
        UPDATE users
        SET plan = 'pro', plan_expires_at = NULL
        WHERE id = ${userId}
      `;
    } else {
      // Extend from current expiry if still active, otherwise from NOW()
      await sql`
        UPDATE users
        SET
          plan = 'pro',
          plan_expires_at = CASE
            WHEN plan = 'pro' AND plan_expires_at IS NULL THEN NULL
            WHEN plan = 'pro' AND plan_expires_at > NOW() THEN plan_expires_at + (${durationDays} * INTERVAL '1 day')
            ELSE NOW() + (${durationDays} * INTERVAL '1 day')
          END
        WHERE id = ${userId}
      `;
    }

    const updatedPlan = await getUserPlan(sql, userId);

    return res.status(200).json({
      ok: true,
      plan: updatedPlan?.plan ?? 'pro',
      planExpiresAt: updatedPlan?.planExpiresAt ?? null,
      durationDays,
    });
  } catch (err: any) {
    console.error('[api/coupon]', err);
    return res.status(500).json({ error: 'Coupon service error' });
  }
}
