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
import { getUserPlan } from './_lib/plan.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESERVED_HANDLES = new Set([
  'dashboard',
  'login',
  'signup',
  'api',
  'u',
  'components',
  'explore',
  'pricing',
  'about',
  'privacy',
  'sitemap.xml',
  'robots.txt',
]);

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

    // Rate limit login/signup attempts per IP (15 requests per 15 min)
    const ip = getClientIp(req);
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

      if (cleanHandle.length < 2) {
        return res.status(400).json({ error: 'Username must be at least 2 characters' });
      }
      if (RESERVED_HANDLES.has(cleanHandle)) {
        return res.status(400).json({ error: 'This username is reserved' });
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
