export const RESERVED_HANDLES = new Set([
  "login",
  "signin",
  "signup",
  "register",
  "logout",
  "signout",
  "auth",
  "oauth",
  "dashboard",
  "admin",
  "administrator",
  "root",
  "system",
  "api",
  "app",
  "u",
  "user",
  "users",
  "profile",
  "account",
  "settings",
  "billing",
  "upgrade",
  "pro",
  "pricing",
  "plan",
  "plans",
  "coupon",
  "coupons",
  "analytics",
  "appearance",
  "links",
  "mypage",
  "overview",
  "about",
  "privacy",
  "terms",
  "tos",
  "contact",
  "support",
  "help",
  "faq",
  "blog",
  "docs",
  "status",
  "explore",
  "home",
  "index",
  "search",
  "components",
  "assets",
  "static",
  "public",
  "favicon.ico",
  "favicon.png",
  "logo.png",
  "robots.txt",
  "sitemap.xml",
  "www",
  "mail",
  "email",
  "shoblink",
  "shoblink.me",
  "official",
  "verify",
  "verified",
  "security",
  "null",
  "undefined",
]);

export const MIN_HANDLE_LENGTH = 2;
export const MAX_HANDLE_LENGTH = 30;
const HANDLE_RE = /^[a-z0-9_.-]+$/;

export function cleanHandleInput(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, "")
    .slice(0, MAX_HANDLE_LENGTH);
}

/** Strictly validates a handle without silently stripping or truncating invalid input */
export function validateHandle(raw: string): string | null {
  const h = raw.trim().toLowerCase();
  if (!h) return "Username is required";
  if (h.length < MIN_HANDLE_LENGTH) return "Username must be at least 2 characters";
  if (h.length > MAX_HANDLE_LENGTH) return `Username must be ${MAX_HANDLE_LENGTH} characters or fewer`;
  if (!HANDLE_RE.test(h)) {
    return "Username can only contain letters, numbers, hyphens, underscores, and dots";
  }
  if (h.startsWith(".") || h.endsWith(".") || h.includes("..")) {
    return "Username cannot start, end, or repeat dots";
  }
  if (h.startsWith("-") || h.endsWith("-") || h.includes("--")) {
    return "Username cannot start, end, or repeat hyphens";
  }
  if (RESERVED_HANDLES.has(h)) {
    return `"${h}" is a reserved name — please choose another username`;
  }
  return null;
}

export function isValidHandle(raw: string): boolean {
  return validateHandle(raw) === null;
}
