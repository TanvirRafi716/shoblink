import type { LinkItem, ProfileConfig } from '../types';

export interface AuthUser {
  id: string;
  email: string;
}

export interface SessionPayload {
  user: AuthUser | null;
  profile?: ProfileConfig | null;
  links?: LinkItem[];
  showBranding?: boolean;
  published?: boolean;
  plan?: 'free' | 'pro';
  planExpiresAt?: string | null;
  isAdmin?: boolean;
}

export interface AdminCoupon {
  code: string;
  durationDays: number | null;
  maxUses: number;
  usedCount: number;
  active: boolean;
  note: string;
  createdAt: string;
}

export interface AdminRedemption {
  id: string;
  code: string;
  email: string;
  username: string;
  redeemedAt: string;
}

export interface AdminPayload {
  stats: { totalUsers: number; proUsers: number };
  coupons: AdminCoupon[];
  redemptions: AdminRedemption[];
}

export interface AnalyticsDay {
  label: string;
  views: number;
  clicks: number;
  visitors: number;
  [key: string]: string | number;
}

export interface AnalyticsPayload {
  totalViews: number;
  todayViews: number;
  totalClicks: number;
  periodClicks: number;
  ctr: number;
  series: AnalyticsDay[];
  recentActivity: { id: string; title: string; clickedAt: string }[];
  devices: { device: string; cnt: number }[];
  sources: { referrer: string; cnt: number }[];
}

export function safeHref(raw: string): string | null {
  const s = (raw || '').trim();
  if (!s) return null;
  const lower = s.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return null;
  }
  if (lower.startsWith('https://') || lower.startsWith('http://') || lower.startsWith('mailto:')) {
    return s;
  }
  return `https://${s.replace(/^\/+/, '')}`;
}

async function jsonFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    credentials: 'include',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

const analyticsCache = new Map<number, { ts: number; data: AnalyticsPayload }>();
let subscribersCache: {
  ts: number;
  data: { id: string; email: string; subscribedAt: string }[];
} | null = null;

export const api = {
  getSession: () => jsonFetch<SessionPayload>('/api/auth'),
  sendSignupCode: (payload: { email: string; password: string; username: string; name?: string }) =>
    jsonFetch<{ ok: boolean; message: string }>('/api/auth?action=signup-code', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  signup: (payload: { email: string; password: string; username: string; code: string; name?: string }) =>
    jsonFetch<SessionPayload>('/api/auth?action=signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    jsonFetch<SessionPayload>('/api/auth?action=login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () =>
    jsonFetch<{ ok: boolean }>('/api/auth?action=logout', {
      method: 'POST',
    }),
  forgotPassword: (email: string) =>
    jsonFetch<{ ok: boolean; message: string }>('/api/auth?action=forgot', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  resetPassword: (payload: { email: string; code: string; newPassword: string }) =>
    jsonFetch<{ ok: boolean }>('/api/auth?action=reset', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    jsonFetch<{ ok: boolean }>('/api/auth?action=change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteAccount: (confirm: string) =>
    jsonFetch<{ ok: boolean }>('/api/auth?action=delete-account', {
      method: 'POST',
      body: JSON.stringify({ confirm }),
    }),
  subscribeEmail: (username: string, email: string) =>
    jsonFetch<{ ok: boolean }>('/api/subscribers', {
      method: 'POST',
      body: JSON.stringify({ username, email }),
    }),
  getCachedSubscribers: () =>
    subscribersCache && Date.now() - subscribersCache.ts < 60_000 ? subscribersCache.data : null,
  getSubscribers: async () => {
    if (subscribersCache && Date.now() - subscribersCache.ts < 60_000) {
      return { subscribers: subscribersCache.data };
    }
    const res = await jsonFetch<{ subscribers: { id: string; email: string; subscribedAt: string }[] }>(
      '/api/subscribers',
    );
    subscribersCache = { ts: Date.now(), data: res.subscribers };
    return res;
  },
  deleteSubscriber: async (id: string) => {
    const res = await jsonFetch<{ ok: boolean }>('/api/subscribers', {
      method: 'DELETE',
      body: JSON.stringify({ id }),
    });
    if (subscribersCache) {
      subscribersCache = {
        ts: subscribersCache.ts,
        data: subscribersCache.data.filter((s) => s.id !== id),
      };
    }
    return res;
  },
  getPublicProfile: (username: string) =>
    jsonFetch<{ profile: ProfileConfig; links: LinkItem[]; showBranding: boolean }>(
      `/api/profile?username=${encodeURIComponent(username)}`,
      { credentials: 'omit' },
    ),
  saveProfile: (payload: { profile: ProfileConfig; showBranding: boolean; published: boolean }) =>
    jsonFetch<{ profile: ProfileConfig }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  saveLinks: (links: LinkItem[]) =>
    jsonFetch<{ links: LinkItem[] }>('/api/links', {
      method: 'PUT',
      body: JSON.stringify({ links }),
    }),
  getCachedAnalytics: (days: 7 | 30 | 90 = 30) => {
    const cached = analyticsCache.get(days);
    return cached && Date.now() - cached.ts < 60_000 ? cached.data : null;
  },
  getAnalytics: async (days: 7 | 30 | 90 = 30) => {
    const cached = analyticsCache.get(days);
    if (cached && Date.now() - cached.ts < 60_000) {
      return cached.data;
    }
    const data = await jsonFetch<AnalyticsPayload>(`/api/analytics?days=${days}`);
    analyticsCache.set(days, { ts: Date.now(), data });
    return data;
  },
  trackView: (username: string) =>
    fetch('/api/click', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'view',
        username,
        referrer: typeof document !== 'undefined' ? document.referrer || '' : '',
      }),
      keepalive: true,
    }).catch(() => {}),
  trackClick: (linkId: string) =>
    fetch('/api/click', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ linkId }),
      keepalive: true,
    }).catch(() => {}),
  redeemCoupon: (code: string) =>
    jsonFetch<{ ok: boolean; plan: 'free' | 'pro'; planExpiresAt: string | null; durationDays: number | null }>(
      '/api/coupon',
      {
        method: 'POST',
        body: JSON.stringify({ code }),
      },
    ),
  getAdminData: () => jsonFetch<AdminPayload>('/api/admin'),
  unlockAdmin: (pin: string) =>
    jsonFetch<{ ok: boolean; unlocked: boolean }>('/api/admin', {
      method: 'POST',
      body: JSON.stringify({ action: 'unlock', pin }),
    }),
  lockAdmin: () =>
    jsonFetch<{ ok: boolean; locked: boolean }>('/api/admin', {
      method: 'POST',
      body: JSON.stringify({ action: 'lock' }),
    }),
  createCoupon: (payload: {
    code?: string;
    durationDays: number | null;
    maxUses: number;
    note?: string;
  }) =>
    jsonFetch<{ coupon: AdminCoupon }>('/api/admin', {
      method: 'POST',
      body: JSON.stringify({ action: 'create', ...payload }),
    }),
  toggleCoupon: (code: string, active: boolean) =>
    jsonFetch<{ ok: boolean }>('/api/admin', {
      method: 'POST',
      body: JSON.stringify({ action: 'toggle', code, active }),
    }),
  deleteCoupon: (code: string) =>
    jsonFetch<{ ok: boolean }>('/api/admin', {
      method: 'POST',
      body: JSON.stringify({ action: 'delete', code }),
    }),
};
