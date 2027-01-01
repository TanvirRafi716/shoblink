import type { NeonQueryFunction } from '@neondatabase/serverless';

export const FREE_MAX_LINKS = 1;
export const FREE_MAX_SOCIALS = 2;
export const FREE_THEME_ID = 'aurora';

export const RESERVED_HANDLES = new Set([
  'login',
  'signin',
  'signup',
  'register',
  'logout',
  'signout',
  'auth',
  'oauth',
  'dashboard',
  'admin',
  'administrator',
  'root',
  'system',
  'api',
  'app',
  'u',
  'user',
  'users',
  'profile',
  'account',
  'settings',
  'billing',
  'upgrade',
  'pro',
  'pricing',
  'plan',
  'plans',
  'coupon',
  'coupons',
  'analytics',
  'appearance',
  'links',
  'mypage',
  'overview',
  'about',
  'privacy',
  'terms',
  'tos',
  'contact',
  'support',
  'help',
  'faq',
  'blog',
  'docs',
  'status',
  'explore',
  'home',
  'index',
  'search',
  'components',
  'assets',
  'static',
  'public',
  'favicon.ico',
  'favicon.png',
  'logo.png',
  'robots.txt',
  'sitemap.xml',
  'www',
  'mail',
  'email',
  'shoblink',
  'shoblink.me',
  'official',
  'verify',
  'verified',
  'security',
  'null',
  'undefined',
]);

export function validateServerHandle(handle: string): string | null {
  if (handle.length < 2) return 'Username must be at least 2 characters';
  if (handle.length > 30) return 'Username must be 30 characters or fewer';
  if (!/^[a-z0-9_.-]+$/.test(handle)) {
    return 'Username can only contain letters, numbers, hyphens, underscores, and dots';
  }
  if (handle.startsWith('.') || handle.endsWith('.') || handle.includes('..')) {
    return 'Username cannot start, end, or repeat dots';
  }
  if (handle.startsWith('-') || handle.endsWith('-') || handle.includes('--')) {
    return 'Username cannot start, end, or repeat hyphens';
  }
  if (RESERVED_HANDLES.has(handle)) {
    return `"${handle}" is a reserved name — please choose another username`;
  }
  return null;
}

export type PlanTier = 'free' | 'pro';

export interface UserPlanInfo {
  email: string;
  plan: PlanTier;
  planExpiresAt: string | null;
  isAdmin: boolean;
}

export function isAdminEmail(email: string | null | undefined): boolean {
  const adminEnv = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (!adminEnv || !email) return false;
  const allowed = adminEnv
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.trim().toLowerCase());
}

export async function ensurePlanTables(sql: NeonQueryFunction<false, false>) {
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS plan TEXT NOT NULL DEFAULT 'free'`.catch(() => {});
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS plan_expires_at TIMESTAMPTZ`.catch(() => {});
  await sql`
    CREATE TABLE IF NOT EXISTS coupons (
      code TEXT PRIMARY KEY,
      duration_days INTEGER,
      max_uses INTEGER NOT NULL DEFAULT 1,
      used_count INTEGER NOT NULL DEFAULT 0,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      note TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `.catch(() => {});
  await sql`
    CREATE TABLE IF NOT EXISTS coupon_redemptions (
      id BIGSERIAL PRIMARY KEY,
      code TEXT NOT NULL REFERENCES coupons(code) ON DELETE CASCADE,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (code, user_id)
    )
  `.catch(() => {});
}

export async function getUserPlan(
  sql: NeonQueryFunction<false, false>,
  userId: string,
): Promise<UserPlanInfo | null> {
  await ensurePlanTables(sql);
  const [row] = await sql`
    SELECT email, plan, plan_expires_at
    FROM users
    WHERE id = ${userId}
  `;
  if (!row) return null;

  const email = String(row.email || '');
  const admin = isAdminEmail(email);
  if (admin) {
    return { email, plan: 'pro', planExpiresAt: null, isAdmin: true };
  }

  let plan: PlanTier = row.plan === 'pro' ? 'pro' : 'free';
  let expiresAt: string | null = row.plan_expires_at ? new Date(row.plan_expires_at).toISOString() : null;

  // Automatically downgrade if subscription expired
  if (plan === 'pro' && expiresAt && new Date(expiresAt).getTime() <= Date.now()) {
    plan = 'free';
    expiresAt = null;
    await sql`UPDATE users SET plan = 'free', plan_expires_at = NULL WHERE id = ${userId}`.catch(() => {});
  }

  return { email, plan, planExpiresAt: expiresAt, isAdmin: false };
}
