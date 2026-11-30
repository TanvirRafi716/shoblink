import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const COOKIE_NAME = 'shoblink_session';
const ADMIN_COOKIE_NAME = 'shoblink_admin_unlock';
const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
const ADMIN_UNLOCK_MAX_AGE_MS = 1000 * 60 * 60 * 2; // 2 hours

function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  const isProd = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
  if (!secret || secret.length < 16) {
    if (isProd) {
      throw new Error('AUTH_SECRET environment variable must be set (16+ characters)');
    }
    return 'dev-local-only-secret-key-12345678';
  }
  return secret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const hashBuf = Buffer.from(hash, 'hex');
  if (derived.length !== hashBuf.length) return false;
  return crypto.timingSafeEqual(derived, hashBuf);
}

/** Dummy scrypt computation to prevent email-enumeration timing attacks on login */
export function dummyVerifyPassword(password: string): void {
  crypto.scryptSync(password, '00000000000000000000000000000000', 64);
}

/** Verify same-origin for state-changing POST/PUT requests (CSRF defense) */
export function verifyCsrfOrigin(req: VercelRequest): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const fwdHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    return !fwdHost || originHost === fwdHost;
  } catch {
    return false;
  }
}

/** Sanitize hex color values to prevent CSS injection */
export function sanitizeColor(raw: unknown, fallback = '#0A1424'): string {
  const s = String(raw ?? '').trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : fallback;
}

export function signSession(userId: string): string {
  const payload = Buffer.from(JSON.stringify({ uid: userId, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySession(token: string | undefined): string | null {
  if (!token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid?: string;
      iat?: number;
    };
    if (!parsed.uid || !parsed.iat) return null;
    if (Date.now() - parsed.iat > SESSION_MAX_AGE_MS) return null;
    return parsed.uid;
  } catch {
    return null;
  }
}

export function getSessionUserId(req: VercelRequest): string | null {
  const cookieHeader = req.headers.cookie || '';
  const match = cookieHeader
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${COOKIE_NAME}=`));
  const token = match ? decodeURIComponent(match.slice(COOKIE_NAME.length + 1)) : undefined;
  return verifySession(token);
}

export function setSessionCookie(res: VercelResponse, userId: string) {
  const token = signSession(userId);
  const isProd = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(SESSION_MAX_AGE_MS / 1000)}${isProd ? '; Secure' : ''}`,
  );
}

export function clearSessionCookie(res: VercelResponse) {
  const isProd = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
  res.setHeader('Set-Cookie', [
    `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isProd ? '; Secure' : ''}`,
    `${ADMIN_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${isProd ? '; Secure' : ''}`,
  ]);
}

/** Timing-safe verification of the separate Admin Passcode stored in ADMIN_PIN */
export function verifyAdminPin(inputPin: string): boolean {
  const expectedPin = (process.env.ADMIN_PIN || '').trim();
  if (!expectedPin || !inputPin) return false;
  const a = crypto.createHash('sha256').update(inputPin.trim()).digest();
  const b = crypto.createHash('sha256').update(expectedPin).digest();
  return crypto.timingSafeEqual(a, b);
}

/** Issue a separate 2-hour HttpOnly SameSite=Strict unlock cookie bound to userId */
export function setAdminUnlockCookie(res: VercelResponse, userId: string) {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, adm: 1, iat: Date.now() }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(`adm:${payload}`).digest('base64url');
  const token = `${payload}.${sig}`;
  const isProd = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
  res.setHeader(
    'Set-Cookie',
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${Math.floor(ADMIN_UNLOCK_MAX_AGE_MS / 1000)}${isProd ? '; Secure' : ''}`,
  );
}

export function clearAdminUnlockCookie(res: VercelResponse) {
  const isProd = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
  res.setHeader(
    'Set-Cookie',
    `${ADMIN_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${isProd ? '; Secure' : ''}`,
  );
}

export function verifyAdminUnlock(req: VercelRequest, expectedUserId: string): boolean {
  const cookieHeader = req.headers.cookie || '';
  const match = cookieHeader
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${ADMIN_COOKIE_NAME}=`));
  const token = match ? decodeURIComponent(match.slice(ADMIN_COOKIE_NAME.length + 1)) : undefined;
  if (!token) return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const expected = crypto.createHmac('sha256', getSecret()).update(`adm:${payload}`).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid?: string;
      adm?: number;
      iat?: number;
    };
    if (parsed.uid !== expectedUserId || parsed.adm !== 1 || !parsed.iat) return false;
    if (Date.now() - parsed.iat > ADMIN_UNLOCK_MAX_AGE_MS) return false;
    return true;
  } catch {
    return false;
  }
}

/** Sanitize user-submitted external URLs to prevent javascript:/data: XSS */
export function sanitizeUrl(raw: unknown): string {
  const s = String(raw ?? '').trim().slice(0, 500);
  if (!s) return 'https://';
  const lower = s.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return 'https://';
  }
  if (lower.startsWith('https://') || lower.startsWith('http://') || lower.startsWith('mailto:')) {
    return s;
  }
  return `https://${s.replace(/^\/+/, '')}`;
}

/** Sanitize avatar/cover/thumbnail image URLs (allow https://, http://, local /path, or safe compressed raster data URLs) */
const SAFE_DATA_IMAGE_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export function sanitizeImageUrl(raw: unknown): string {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  if (s.startsWith('data:image/')) {
    if (s.length <= 350_000 && SAFE_DATA_IMAGE_RE.test(s)) {
      return s;
    }
    return '';
  }
  const clipped = s.slice(0, 600);
  const lower = clipped.toLowerCase();
  if (lower.startsWith('https://') || lower.startsWith('http://') || clipped.startsWith('/')) {
    return clipped.replace(/["'()<>]/g, '');
  }
  return '';
}

/** Lightweight in-memory rate limiter for warm serverless instances */
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function getClientIp(req: VercelRequest): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string') return fwd.split(',')[0].trim();
  if (Array.isArray(fwd) && fwd[0]) return fwd[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}
