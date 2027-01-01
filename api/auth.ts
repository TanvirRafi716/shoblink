import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  checkRateLimit,
  clearSessionCookie,
  dummyVerifyPassword,
  getClientIp,
  getSessionUserId,
  hashPassword,
  sanitizeImageUrl,
  setSessionCookie,
  verifyCsrfOrigin,
  verifyPassword,
} from './_lib/auth.js';
import { getSql, mapLinkRow, mapProfileRow } from './_lib/db.js';
import {
  hashEmailCode,
  hashResetCode,
  sendResetCodeEmail,
  sendSignupCodeEmail,
  verifyEmailCodeHash,
  verifyResetCodeHash,
} from './_lib/mail.js';
import { getUserPlan, RESERVED_HANDLES, validateServerHandle } from './_lib/plan.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OAUTH_STATE_COOKIE = 'shoblink_oauth_state';

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  '10minutemail.com',
  'guerrillamail.com',
  'yopmail.com',
  'trashmail.com',
  'throwawaymail.com',
  'sharklasers.com',
  'getnada.com',
  'dispostable.com',
  'maildrop.cc',
  'fakeinbox.com',
  'mintemail.com',
  'mohmal.com',
  'mailnesia.com',
  'emailondeck.com',
]);

async function checkEmailDomainDeliverable(email: string): Promise<string | null> {
  const domain = email.split('@')[1]?.toLowerCase() || '';
  if (!domain || DISPOSABLE_DOMAINS.has(domain)) {
    return 'Temporary or disposable emails are not allowed. Please use a real email.';
  }
  try {
    const mx = await Promise.race([
      dns.resolveMx(domain),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('DNS_TIMEOUT')), 2500)),
    ]);
    if (!Array.isArray(mx) || mx.length === 0) {
      return 'This email domain cannot receive emails. Please use a valid email.';
    }
  } catch (err: any) {
    if (err?.message === 'DNS_TIMEOUT') return null; // Fail open on transient DNS timeout; OTP still verifies ownership
    if (err?.code === 'ENOTFOUND' || err?.code === 'ENODATA' || err?.code === 'ENOTIMP') {
      return 'This email domain does not exist. Please check your email address.';
    }
  }
  return null;
}

async function ensureEmailVerificationsTable(sql: ReturnType<typeof getSql>) {
  await sql`
    CREATE TABLE IF NOT EXISTS email_verifications (
      id BIGSERIAL PRIMARY KEY,
      email TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at TIMESTAMPTZ NOT NULL,
      used BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
}

function getRequestOrigin(req: VercelRequest): string {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'www.shoblink.me')
    .split(',')[0]
    .trim();
  const proto = String(req.headers['x-forwarded-proto'] || 'https')
    .split(',')[0]
    .trim();
  return `${proto}://${host}`;
}

function signOAuthState(payloadObj: { nonce: string; handle: string; iat: number }): string {
  const secret = process.env.AUTH_SECRET || 'dev-local-only-secret-key-12345678';
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(`oauth:${payload}`).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyOAuthState(token: string): { nonce: string; handle: string; iat: number } | null {
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const secret = process.env.AUTH_SECRET || 'dev-local-only-secret-key-12345678';
  const expected = crypto.createHmac('sha256', secret).update(`oauth:${payload}`).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      nonce?: string;
      handle?: string;
      iat?: number;
    };
    if (!parsed.nonce || !parsed.iat) return null;
    if (Date.now() - parsed.iat > 10 * 60 * 1000) return null;
    return { nonce: parsed.nonce, handle: parsed.handle || '', iat: parsed.iat };
  } catch {
    return null;
  }
}

function readCookie(req: VercelRequest, name: string): string {
  const cookieHeader = req.headers.cookie || '';
  const match = cookieHeader
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : '';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const sql = getSql();

    if (req.method === 'GET') {
      const action = (req.query.action as string) || '';

      // Start Google OAuth 2.0 flow
      if (action === 'google-start') {
        const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
        if (!clientId) {
          return res.redirect(302, '/login?error=google_not_configured');
        }
        const rawHandle = String(req.query.handle || '')
          .toLowerCase()
          .replace(/[^a-z0-9_.-]/g, '')
          .slice(0, 30);
        const nonce = crypto.randomBytes(16).toString('hex');
        const stateToken = signOAuthState({ nonce, handle: rawHandle, iat: Date.now() });
        const isProd = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
        res.setHeader(
          'Set-Cookie',
          `${OAUTH_STATE_COOKIE}=${encodeURIComponent(stateToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${isProd ? '; Secure' : ''}`,
        );
        const redirectUri = `${getRequestOrigin(req)}/api/auth?action=google-callback`;
        const params = new URLSearchParams({
          client_id: clientId,
          redirect_uri: redirectUri,
          response_type: 'code',
          scope: 'openid email profile',
          state: stateToken,
          prompt: 'select_account',
        });
        return res.redirect(302, `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
      }

      // Google OAuth 2.0 callback
      if (action === 'google-callback') {
        const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
        const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
        const code = String(req.query.code || '').trim();
        const state = String(req.query.state || '').trim();
        const cookieState = readCookie(req, OAUTH_STATE_COOKIE);

        if (!clientId || !clientSecret || !code || !state || !cookieState) {
          return res.redirect(302, '/login?error=google_failed');
        }

        const stateBuf = Buffer.from(state);
        const cookieBuf = Buffer.from(cookieState);
        if (stateBuf.length !== cookieBuf.length || !crypto.timingSafeEqual(stateBuf, cookieBuf)) {
          return res.redirect(302, '/login?error=google_state');
        }

        const parsedState = verifyOAuthState(state);
        if (!parsedState) {
          return res.redirect(302, '/login?error=google_expired');
        }

        const redirectUri = `${getRequestOrigin(req)}/api/auth?action=google-callback`;
        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: redirectUri,
            grant_type: 'authorization_code',
          }),
        });
        const tokenData = (await tokenRes.json().catch(() => ({}))) as { access_token?: string };
        if (!tokenRes.ok || !tokenData.access_token) {
          return res.redirect(302, '/login?error=google_token');
        }

        const userInfoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        const profileInfo = (await userInfoRes.json().catch(() => ({}))) as {
          email?: string;
          email_verified?: boolean;
          name?: string;
          picture?: string;
        };

        const gEmail = String(profileInfo.email || '').trim().toLowerCase().slice(0, 160);
        if (!gEmail || !profileInfo.email_verified) {
          return res.redirect(302, '/login?error=google_unverified');
        }

        let [existingUser] = await sql`SELECT id, email FROM users WHERE email = ${gEmail}`;

        if (!existingUser) {
          const randomPassHash = hashPassword(crypto.randomBytes(32).toString('hex'));
          const [created] = await sql`
            INSERT INTO users (email, password_hash)
            VALUES (${gEmail}, ${randomPassHash})
            RETURNING id, email
          `;
          existingUser = created;

          // Pick a clean, unique, non-reserved username
          let candidate = parsedState.handle || gEmail.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 22);
          if (candidate.length < 2 || RESERVED_HANDLES.has(candidate) || validateServerHandle(candidate)) {
            candidate = `user${crypto.randomInt(1000, 99999)}`;
          }

          let finalHandle = candidate;
          for (let i = 0; i < 6; i++) {
            const clash = await sql`SELECT user_id FROM profiles WHERE LOWER(username) = ${finalHandle}`;
            if (clash.length === 0) break;
            finalHandle = `${candidate.slice(0, 22)}${crypto.randomInt(10, 9999)}`;
          }

          const displayName = String(profileInfo.name || finalHandle).trim().slice(0, 80);
          const safeAvatar = sanitizeImageUrl(profileInfo.picture);

          await sql`
            INSERT INTO profiles (user_id, username, name, avatar)
            VALUES (${existingUser.id}, ${finalHandle}, ${displayName}, ${safeAvatar})
          `;
        }

        const isProd = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
        setSessionCookie(res, String(existingUser.id));
        const sessionHeader = res.getHeader('Set-Cookie');
        const clearState = `${OAUTH_STATE_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isProd ? '; Secure' : ''}`;
        if (typeof sessionHeader === 'string') {
          res.setHeader('Set-Cookie', [sessionHeader, clearState]);
        } else if (Array.isArray(sessionHeader)) {
          res.setHeader('Set-Cookie', [...sessionHeader, clearState]);
        }

        return res.redirect(302, '/dashboard/overview');
      }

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

    // Authenticated: change password
    if (action === 'change-password') {
      const userId = getSessionUserId(req);
      if (!userId) return res.status(401).json({ error: 'Unauthorized' });
      if (!checkRateLimit(`chgpw:${userId}`, 8, 15 * 60 * 1000)) {
        return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
      }

      const body = (req.body || {}) as { currentPassword?: string; newPassword?: string };
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');

      if (!currentPassword || newPassword.length < 6 || newPassword.length > 128) {
        return res.status(400).json({ error: 'Current password and new password (6–128 chars) required' });
      }

      const [userRow] = await sql`SELECT password_hash FROM users WHERE id = ${userId}`;
      if (!userRow || !verifyPassword(currentPassword, String(userRow.password_hash))) {
        return res.status(400).json({ error: 'Current password is incorrect' });
      }

      const newHash = hashPassword(newPassword);
      await sql`UPDATE users SET password_hash = ${newHash} WHERE id = ${userId}`;
      return res.status(200).json({ ok: true });
    }

    // Authenticated: permanently delete account & all data (ON DELETE CASCADE)
    if (action === 'delete-account') {
      const userId = getSessionUserId(req);
      if (!userId) return res.status(401).json({ error: 'Unauthorized' });
      if (!checkRateLimit(`delacc:${userId}`, 5, 15 * 60 * 1000)) {
        return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
      }

      const confirm = String((req.body as { confirm?: string } | undefined)?.confirm || '').trim();
      if (confirm !== 'DELETE') {
        return res.status(400).json({ error: 'Type DELETE to confirm account deletion' });
      }

      await sql`DELETE FROM users WHERE id = ${userId}`;
      clearSessionCookie(res);
      return res.status(200).json({ ok: true });
    }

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

    const { email, password, username, name, code } = (req.body || {}) as {
      email?: string;
      password?: string;
      username?: string;
      name?: string;
      code?: string;
    };

    const cleanEmail = (email || '').trim().toLowerCase().slice(0, 160);
    if (!EMAIL_RE.test(cleanEmail) || !password || password.length < 6 || password.length > 128) {
      return res.status(400).json({ error: 'Valid email and password (6–128 chars) required' });
    }

    if (action === 'signup-code') {
      if (
        !checkRateLimit(`signup-code:ip:${ip}`, 6, 15 * 60 * 1000) ||
        !checkRateLimit(`signup-code:email:${cleanEmail}`, 3, 15 * 60 * 1000)
      ) {
        return res.status(429).json({ error: 'Too many verification requests. Please wait a few minutes.' });
      }

      if (!(process.env.SMTP_USER || '').trim() || !(process.env.SMTP_PASS || '').trim()) {
        return res.status(503).json({ error: 'Email verification is not configured on the server yet.' });
      }

      const cleanHandle = (username || cleanEmail.split('@')[0])
        .toLowerCase()
        .replace(/[^a-z0-9_.-]/g, '')
        .slice(0, 30);

      const handleErr = validateServerHandle(cleanHandle);
      if (handleErr) {
        return res.status(400).json({ error: handleErr });
      }

      const domainErr = await checkEmailDomainDeliverable(cleanEmail);
      if (domainErr) {
        return res.status(400).json({ error: domainErr });
      }

      const existingEmail = await sql`SELECT id FROM users WHERE email = ${cleanEmail}`;
      if (existingEmail.length > 0) {
        return res.status(409).json({ error: 'Email is already registered' });
      }

      const existingHandle = await sql`SELECT user_id FROM profiles WHERE LOWER(username) = ${cleanHandle}`;
      if (existingHandle.length > 0) {
        return res.status(409).json({ error: 'Username is already taken' });
      }

      await ensureEmailVerificationsTable(sql);
      await sql`UPDATE email_verifications SET used = TRUE WHERE email = ${cleanEmail} AND used = FALSE`;

      const otp = String(crypto.randomInt(100000, 1000000));
      const codeHash = hashEmailCode('signup', cleanEmail, otp);
      await sql`
        INSERT INTO email_verifications (email, code_hash, expires_at)
        VALUES (${cleanEmail}, ${codeHash}, NOW() + INTERVAL '15 minutes')
      `;
      await sendSignupCodeEmail(cleanEmail, otp);

      return res.status(200).json({
        ok: true,
        message: `We sent a 6-digit verification code to ${cleanEmail}`,
      });
    }

    if (action === 'signup') {
      const cleanCode = String(code || '').replace(/\D/g, '').slice(0, 6);
      if (cleanCode.length !== 6) {
        return res.status(400).json({ error: 'Enter the 6-digit verification code sent to your email' });
      }

      const cleanHandle = (username || cleanEmail.split('@')[0])
        .toLowerCase()
        .replace(/[^a-z0-9_.-]/g, '')
        .slice(0, 30);

      const handleErr = validateServerHandle(cleanHandle);
      if (handleErr) {
        return res.status(400).json({ error: handleErr });
      }

      const domainErr = await checkEmailDomainDeliverable(cleanEmail);
      if (domainErr) {
        return res.status(400).json({ error: domainErr });
      }

      const existingEmail = await sql`SELECT id FROM users WHERE email = ${cleanEmail}`;
      if (existingEmail.length > 0) {
        return res.status(409).json({ error: 'Email is already registered' });
      }

      const existingHandle = await sql`SELECT user_id FROM profiles WHERE LOWER(username) = ${cleanHandle}`;
      if (existingHandle.length > 0) {
        return res.status(409).json({ error: 'Username is already taken' });
      }

      await ensureEmailVerificationsTable(sql);
      const [verifyRow] = await sql`
        SELECT id, code_hash, attempts
        FROM email_verifications
        WHERE email = ${cleanEmail} AND used = FALSE AND expires_at > NOW()
        ORDER BY created_at DESC
        LIMIT 1
      `;

      if (!verifyRow) {
        return res.status(400).json({ error: 'Invalid or expired verification code' });
      }

      const ok = verifyEmailCodeHash('signup', cleanEmail, cleanCode, String(verifyRow.code_hash));
      if (!ok) {
        const nextAttempts = Number(verifyRow.attempts || 0) + 1;
        await sql`
          UPDATE email_verifications
          SET attempts = ${nextAttempts}, used = ${nextAttempts >= 5}
          WHERE id = ${verifyRow.id}
        `;
        return res.status(400).json({ error: 'Invalid or expired verification code' });
      }

      await sql`UPDATE email_verifications SET used = TRUE WHERE email = ${cleanEmail} AND used = FALSE`;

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
