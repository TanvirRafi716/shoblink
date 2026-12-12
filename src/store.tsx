import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Check } from "lucide-react";
import type { LinkItem, ProfileConfig } from "./types";
import { DEFAULT_LINKS, DEFAULT_PROFILE } from "./data/sample";
import { themeById } from "./data/themes";
import { api, type AuthUser } from "./lib/api";

// ---------- Clean HTML5 Path Router ----------
export type Route = { path: string; segments: string[] };

const NAV_EVENT = "shoblink:navigate";

function readRoute(): Route {
  // Backwards-compatible support for legacy #/... links
  if (window.location.hash.startsWith("#/")) {
    const legacy = window.location.hash.slice(1);
    window.history.replaceState(null, "", legacy);
  }
  const path = window.location.pathname || "/";
  return { path, segments: path.split("/").filter(Boolean) };
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(readRoute);
  useEffect(() => {
    const onChange = () => {
      setRoute(readRoute());
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    };
    window.addEventListener("popstate", onChange);
    window.addEventListener(NAV_EVENT, onChange);
    return () => {
      window.removeEventListener("popstate", onChange);
      window.removeEventListener(NAV_EVENT, onChange);
    };
  }, []);
  return route;
}

export function navigate(path: string) {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (window.location.pathname + window.location.search === normalized) return;
  window.history.pushState(null, "", normalized);
  window.dispatchEvent(new Event(NAV_EVENT));
}

/** Scroll to a landing-page section, navigating home first when needed. */
export function goToSection(id: string) {
  const scroll = () =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  if (readRoute().path !== "/") {
    navigate("/");
    setTimeout(scroll, 120);
  } else scroll();
}

// ---------- App state ----------
interface AppState {
  user: AuthUser | null;
  authLoading: boolean;
  plan: "free" | "pro";
  planExpiresAt: string | null;
  isPro: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, username: string, code: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;
  redeemCoupon: (code: string) => Promise<void>;
  profile: ProfileConfig;
  profileError: string | null;
  saveProfileNow: () => Promise<boolean>;
  updateProfile: (patch: Partial<ProfileConfig>) => void;
  applyTheme: (id: string) => void;
  links: LinkItem[];
  setLinks: React.Dispatch<React.SetStateAction<LinkItem[]>>;
  showBranding: boolean;
  setShowBranding: (v: boolean) => void;
  published: boolean;
  setPublished: (v: boolean) => void;
  toast: (msg: string) => void;
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [plan, setPlan] = useState<"free" | "pro">("free");
  const [planExpiresAt, setPlanExpiresAt] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<ProfileConfig>(DEFAULT_PROFILE);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [links, setLinks] = useState<LinkItem[]>(DEFAULT_LINKS);
  const [showBranding, setShowBranding] = useState(true);
  const [published, setPublished] = useState(true);
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);
  const idRef = useRef(0);
  const syncingRef = useRef(false);

  // Ensure light mode is always active (clears any previous dark mode preference)
  useEffect(() => {
    document.documentElement.classList.remove("dark");
    try {
      localStorage.removeItem("shoblink:dark");
    } catch {
      // ignore
    }
  }, []);

  // Check if a real Neon-backed session exists on load
  useEffect(() => {
    api
      .getSession()
      .then((res) => {
        if (res.user && res.profile) {
          syncingRef.current = true;
          setUser(res.user);
          setPlan(res.plan ?? "free");
          setPlanExpiresAt(res.planExpiresAt ?? null);
          setIsAdmin(Boolean(res.isAdmin));
          setProfile(res.profile);
          setLinks(res.links ?? []);
          setShowBranding(res.showBranding ?? true);
          setPublished(res.published ?? true);
          setTimeout(() => {
            syncingRef.current = false;
          }, 50);
        }
      })
      .catch(() => {
        // No active session or API not configured
      })
      .finally(() => {
        setAuthLoading(false);
      });
  }, []);

  const toast = useCallback((msg: string) => {
    const id = ++idRef.current;
    setToasts((t) => [...t, { id, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);

  // Debounced sync to Neon DB when logged in
  useEffect(() => {
    if (!user || syncingRef.current) return;
    const t = setTimeout(() => {
      api
        .saveProfile({ profile, showBranding, published })
        .then(() => {
          setProfileError(null);
        })
        .catch((err: any) => {
          const msg = err?.message || "Could not save profile changes";
          setProfileError(msg);
          toast(msg);
        });
    }, 450);
    return () => clearTimeout(t);
  }, [user, profile, showBranding, published, toast]);

  useEffect(() => {
    if (!user || syncingRef.current) return;
    const t = setTimeout(() => {
      api.saveLinks(links).catch(() => {});
    }, 450);
    return () => clearTimeout(t);
  }, [user, links]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login({ email, password });
    syncingRef.current = true;
    setUser(res.user);
    setPlan(res.plan ?? "free");
    setPlanExpiresAt(res.planExpiresAt ?? null);
    setIsAdmin(Boolean(res.isAdmin));
    if (res.profile) setProfile(res.profile);
    setLinks(res.links ?? []);
    setShowBranding(res.showBranding ?? true);
    setPublished(res.published ?? true);
    setTimeout(() => {
      syncingRef.current = false;
    }, 50);
  }, []);

  const signup = useCallback(
    async (email: string, password: string, username: string, code: string, name?: string) => {
      const res = await api.signup({ email, password, username, code, name });
      syncingRef.current = true;
      setUser(res.user);
      setPlan(res.plan ?? "free");
      setPlanExpiresAt(res.planExpiresAt ?? null);
      setIsAdmin(Boolean(res.isAdmin));
      if (res.profile) setProfile(res.profile);
      setLinks(res.links ?? []);
      setShowBranding(res.showBranding ?? true);
      setPublished(res.published ?? true);
      setTimeout(() => {
        syncingRef.current = false;
      }, 50);
    },
    [],
  );

  const logout = useCallback(async () => {
    await api.logout().catch(() => {});
    setUser(null);
    setPlan("free");
    setPlanExpiresAt(null);
    setIsAdmin(false);
    setProfile(DEFAULT_PROFILE);
    setLinks(DEFAULT_LINKS);
    setShowBranding(true);
    setPublished(true);
  }, []);

  const redeemCoupon = useCallback(async (code: string) => {
    const res = await api.redeemCoupon(code);
    setPlan(res.plan);
    setPlanExpiresAt(res.planExpiresAt);
  }, []);

  const updateProfile = useCallback((patch: Partial<ProfileConfig>) => {
    setProfileError(null);
    setProfile((p) => ({ ...p, ...patch }));
  }, []);

  const saveProfileNow = useCallback(async () => {
    if (!user) return false;
    try {
      await api.saveProfile({ profile, showBranding, published });
      setProfileError(null);
      return true;
    } catch (err: any) {
      const msg = err?.message || "Could not save profile changes";
      setProfileError(msg);
      toast(msg);
      return false;
    }
  }, [user, profile, showBranding, published, toast]);

  const applyTheme = useCallback((id: string) => {
    const t = themeById(id);
    setProfile((p) => ({
      ...p,
      themeId: t.id,
      bgMode: "theme",
      buttonStyle: t.buttonStyle,
      buttonShape: t.buttonShape,
      buttonColor: t.buttonColor,
      buttonText: t.buttonText,
      font: t.font,
      textColor: t.text,
    }));
  }, []);

  const value = useMemo<AppState>(
    () => ({
      user,
      authLoading,
      plan,
      planExpiresAt,
      isPro: plan === "pro",
      isAdmin,
      login,
      signup,
      logout,
      redeemCoupon,
      profile,
      profileError,
      saveProfileNow,
      updateProfile,
      applyTheme,
      links,
      setLinks,
      showBranding,
      setShowBranding,
      published,
      setPublished,
      toast,
    }),
    [
      user,
      authLoading,
      plan,
      planExpiresAt,
      isAdmin,
      login,
      signup,
      logout,
      redeemCoupon,
      profile,
      profileError,
      saveProfileNow,
      updateProfile,
      applyTheme,
      links,
      showBranding,
      published,
      toast,
    ],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[100] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className="animate-pop flex items-center gap-2.5 rounded-full bg-ink py-2 pr-4.5 pl-2 text-[13.5px] text-white shadow-[0_12px_30px_-12px_rgba(0,0,0,.5)]"
          >
            <span className="grid size-6 place-items-center rounded-full bg-lime text-ink">
              <Check className="size-3.5" strokeWidth={3} />
            </span>
            {t.msg}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used within AppProvider");
  return v;
}
