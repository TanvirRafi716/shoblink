import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  checkRateLimit,
  clearSessionCookie,
  dummyVerifyPassword,
  getClientIp,
  getSessionUserId,
  hashPassword,
  setSessionCookie,
  verifyCsrfOrigin,
  verifyPassword,
} from './_lib/auth.js';
import { getSql, mapLinkRow, mapProfileRow } from './_lib/db.js';
import { hashResetCode, sendResetCodeEmail, verifyResetCodeHash } from './_lib/mail.js';
import { getUserPlan, validateServerHandle } from './_lib/plan.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const sql = getSql();

    if (req.method === 'GET') {
      const userId = getSessionUserId(req);
      if (!userId) return res.status(200).json({ user: null });

      const [user] = await sql`SELECT id, email FROM users WHERE id = ${userId}`;
      if (!user) return res.status(200).json({ user: null });

      const [profileRow] = await sql`SELECT * FROM profiles WHERE user_id = ${userId}`;
      const linkRows = await sql`SELECT * FROM links WHERE user_id = ${userId} ORDER BY sort_order ASC`;
      const planInfo = await getUserPlan(sql, userId);

      return res.status(200).json({
        user,
        profile: profileRow ? mapProfileRow(profileRow) : null,
        showBranding: profileRow?.show_branding ?? true,
        published: profileRow?.published ?? true,
        links: linkRows.map(mapLinkRow),
        plan: planInfo?.plan ?? 'free',
        planExpiresAt: planInfo?.planExpiresAt ?? null,
        isAdmin: planInfo?.isAdmin ?? false,
      });
    }

    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    if (!verifyCsrfOrigin(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked' });
    }

    const action = (req.query.action as string) || '';

    if (action === 'logout') {
      clearSessionCookie(res);
      return res.status(200).json({ ok: true });
    }

    const ip = getClientIp(req);

    // Step 1: Request 6-digit password reset code via Gmail SMTP
    if (action === 'forgot') {
      const rawEmail = String((req.body as { email?: string } | undefined)?.email || '')
        .trim()
        .toLowerCase()
        .slice(0, 160);

      if (!EMAIL_RE.test(rawEmail)) {
        return res.status(400).json({ error: 'Please enter a valid email address' });
      }

      // Strict rate limits to prevent email spam / abuse
      if (
        !checkRateLimit(`forgot:ip:${ip}`, 5, 15 * 60 * 1000) ||
        !checkRateLimit(`forgot:email:${rawEmail}`, 3, 15 * 60 * 1000)
      ) {
        return res.status(429).json({ error: 'Too many reset requests. Please wait 15 minutes.' });
      }

      if (!(process.env.SMTP_USER || '').trim() || !(process.env.SMTP_PASS || '').trim()) {
        return res.status(503).json({ error: 'Password reset email is not configured on the server yet.' });
      }

      await sql`
        CREATE TABLE IF NOT EXISTS password_resets (
          id BIGSERIAL PRIMARY KEY,
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          code_hash TEXT NOT NULL,
          attempts INTEGER NOT NULL DEFAULT 0,
          expires_at TIMESTAMPTZ NOT NULL,
          used BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      const [user] = await sql`SELECT id, email FROM users WHERE email = ${rawEmail}`;
      if (user) {
        // Invalidate previous unused reset codes for this user
        await sql`UPDATE password_resets SET used = TRUE WHERE user_id = ${user.id} AND used = FALSE`;
        const code = String(crypto.randomInt(100000, 1000000));
        const codeHash = hashResetCode(String(user.id), code);
        await sql`
          INSERT INTO password_resets (user_id, code_hash, expires_at)
          VALUES (${user.id}, ${codeHash}, NOW() + INTERVAL '15 minutes')
        `;
        await sendResetCodeEmail(String(user.email), code);
      }

      // Always return generic success to prevent email enumeration
      return res.status(200).json({
        ok: true,
        message: 'If an account exists for this email, a 6-digit reset code has been sent.',
      });
    }

    // Step 2: Verify 6-digit code & update password
    if (action === 'reset') {
      if (!checkRateLimit(`reset:ip:${ip}`, 10, 15 * 60 * 1000)) {
        return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
      }

      const body = (req.body || {}) as { email?: string; code?: string; newPassword?: string };
      const rawEmail = String(body.email || '').trim().toLowerCase().slice(0, 160);
      const code = String(body.code || '').replace(/\D/g, '').slice(0, 6);
      const newPassword = String(body.newPassword || '');

      if (!EMAIL_RE.test(rawEmail) || code.length !== 6) {
        return res.status(400).json({ error: 'Enter your email and the 6-digit reset code' });
      }
      if (newPassword.length < 6 || newPassword.length > 128) {
        return res.status(400).json({ error: 'New password must be 6–128 characters' });
      }

      const [user] = await sql`SELECT id FROM users WHERE email = ${rawEmail}`;
      if (!user) {
        return res.status(400).json({ error: 'Invalid or expired reset code' });
      }

      const [resetRow] = await sql`
        SELECT id, code_hash, attempts
        FROM password_resets
        WHERE user_id = ${user.id} AND used = FALSE AND expires_at > NOW()
        ORDER BY created_at DESC
        LIMIT 1
      `;

      if (!resetRow) {
        return res.status(400).json({ error: 'Invalid or expired reset code' });
      }

      const ok = verifyResetCodeHash(String(user.id), code, String(resetRow.code_hash));
      if (!ok) {
        const nextAttempts = Number(resetRow.attempts || 0) + 1;
        await sql`
          UPDATE password_resets
          SET attempts = ${nextAttempts}, used = ${nextAttempts >= 5}
          WHERE id = ${resetRow.id}
        `;
        return res.status(400).json({ error: 'Invalid or expired reset code' });
      }

      const newHash = hashPassword(newPassword);
      await sql`UPDATE users SET password_hash = ${newHash} WHERE id = ${user.id}`;
      await sql`UPDATE password_resets SET used = TRUE WHERE user_id = ${user.id} AND used = FALSE`;

      return res.status(200).json({ ok: true });
    }

    // Rate limit login/signup attempts per IP (15 requests per 15 min)
    if (!checkRateLimit(`auth:${ip}`, 15, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many attempts. Please try again in a few minutes.' });
    }

    const { email, password, username, name } = (req.body || {}) as {
      email?: string;
      password?: string;
      username?: string;
      name?: string;
    };

    const cleanEmail = (email || '').trim().toLowerCase().slice(0, 160);
    if (!EMAIL_RE.test(cleanEmail) || !password || password.length < 6 || password.length > 128) {
      return res.status(400).json({ error: 'Valid email and password (6–128 chars) required' });
    }

    if (action === 'signup') {
      const cleanHandle = (username || cleanEmail.split('@')[0])
        .toLowerCase()
        .replace(/[^a-z0-9_.]/g, '')
        .slice(0, 30);

      const handleErr = validateServerHandle(cleanHandle);
      if (handleErr) {
        return res.status(400).json({ error: handleErr });
      }

      const existingEmail = await sql`SELECT id FROM users WHERE email = ${cleanEmail}`;
      if (existingEmail.length > 0) {
        return res.status(409).json({ error: 'Email is already registered' });
      }

      const existingHandle = await sql`SELECT user_id FROM profiles WHERE LOWER(username) = ${cleanHandle}`;
      if (existingHandle.length > 0) {
        return res.status(409).json({ error: 'Username is already taken' });
      }

      const passwordHash = hashPassword(password);
      const [newUser] = await sql`
        INSERT INTO users (email, password_hash)
        VALUES (${cleanEmail}, ${passwordHash})
        RETURNING id, email
      `;

      const displayName = (name || cleanHandle).trim().slice(0, 80);
      const [profileRow] = await sql`
        INSERT INTO profiles (user_id, username, name)
        VALUES (${newUser.id}, ${cleanHandle}, ${displayName})
        RETURNING *
      `;

      const planInfo = await getUserPlan(sql, newUser.id);
      setSessionCookie(res, newUser.id);
      return res.status(201).json({
        user: newUser,
        profile: mapProfileRow(profileRow),
        showBranding: profileRow.show_branding,
        published: profileRow.published,
        links: [],
        plan: planInfo?.plan ?? 'free',
        planExpiresAt: planInfo?.planExpiresAt ?? null,
        isAdmin: planInfo?.isAdmin ?? false,
      });
    }

    if (action === 'login') {
      const [user] = await sql`SELECT id, email, password_hash FROM users WHERE email = ${cleanEmail}`;
      if (!user) {
        dummyVerifyPassword(password);
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      if (!verifyPassword(password, user.password_hash)) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const [profileRow] = await sql`SELECT * FROM profiles WHERE user_id = ${user.id}`;
      const linkRows = await sql`SELECT * FROM links WHERE user_id = ${user.id} ORDER BY sort_order ASC`;
      const planInfo = await getUserPlan(sql, user.id);

      setSessionCookie(res, user.id);
      return res.status(200).json({
        user: { id: user.id, email: user.email },
        profile: profileRow ? mapProfileRow(profileRow) : null,
        showBranding: profileRow?.show_branding ?? true,
        published: profileRow?.published ?? true,
        links: linkRows.map(mapLinkRow),
        plan: planInfo?.plan ?? 'free',
        planExpiresAt: planInfo?.planExpiresAt ?? null,
        isAdmin: planInfo?.isAdmin ?? false,
      });
    }

    return res.status(400).json({ error: 'Unknown action' });
  } catch (err: any) {
    console.error('[api/auth]', err);
    return res.status(500).json({ error: 'Authentication service error' });
  }
}
