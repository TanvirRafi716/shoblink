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

export function cleanHandleInput(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, "")
    .slice(0, 30);
}

/** Returns an error string if invalid/reserved, or null if valid */
export function validateHandle(raw: string): string | null {
  const h = cleanHandleInput(raw);
  if (!h) return "Username is required";
  if (h.length < 2) return "Username must be at least 2 characters";
  if (h.startsWith(".") || h.endsWith(".") || h.includes("..")) {
    return "Username cannot start, end, or repeat dots";
  }
  if (RESERVED_HANDLES.has(h)) {
    return `"${h}" is a reserved name — please choose another username`;
  }
  return null;
}
