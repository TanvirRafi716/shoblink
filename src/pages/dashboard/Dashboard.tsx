import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import {
  BarChart3,
  Copy,
  Crown,
  ExternalLink,
  Eye,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Palette,
  Plus,
  Settings as SettingsIcon,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { navigate, useApp } from "../../store";
import { Logo, LogoMark } from "../../components/icons";
import { Avatar, Tooltip, cx } from "../../components/ui";
import Overview from "./Overview";
import MyPage from "./MyPage";
import Links from "./Links";
import Appearance from "./Appearance";
import Analytics from "./Analytics";
import Settings from "./Settings";
import Upgrade from "./Upgrade";
import Admin from "./Admin";
import Auth from "../Auth";

export const SECTIONS = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutDashboard,
    title: "Overview",
    sub: "Your creator HQ at a glance",
  },
  {
    id: "my-page",
    label: "My Page",
    icon: UserRound,
    title: "My Page",
    sub: "Share, preview and publish your page",
  },
  {
    id: "links",
    label: "Links",
    icon: Link2,
    title: "Links",
    sub: "Add, reorder and schedule your links",
  },
  {
    id: "appearance",
    label: "Appearance",
    icon: Palette,
    title: "Appearance",
    sub: "Design a page that feels like you",
  },
  {
    id: "analytics",
    label: "Analytics",
    icon: BarChart3,
    title: "Analytics",
    sub: "Understand your audience",
  },
  {
    id: "settings",
    label: "Settings",
    icon: SettingsIcon,
    title: "Settings",
    sub: "Account and preferences",
  },
  {
    id: "upgrade",
    label: "Pro",
    icon: Crown,
    title: "Subscription",
    sub: "Redeem a coupon to unlock Pro",
  },
  {
    id: "admin",
    label: "Admin",
    icon: ShieldCheck,
    title: "Admin",
    sub: "Manage coupons",
  },
] as const;

export const UrlPill = memo(function UrlPill({
  className,
  compact,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { profile, toast } = useApp();
  const url = `shoblink.me/${profile.username}`;
  return (
    <div
      className={cx(
        "dash-url-pill flex h-10 items-center gap-1 rounded-full border border-[#E4EAF2] bg-white pr-1.5 pl-3.5 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.14)] transition hover:border-[#CBD5E1]",
        className,
      )}
    >
      <span className="mr-1.5 size-2 shrink-0 rounded-full bg-[#14B8A6] ring-4 ring-[#14B8A6]/15" />
      <span
        className={cx(
          "truncate font-mono text-[12px] text-ink-3",
          compact ? "min-w-0 flex-1" : "max-w-[190px]",
        )}
      >
        shoblink.me/<span className="font-semibold text-ink">{profile.username}</span>
      </span>
      <span className="mx-1 h-4 w-px bg-[#E6ECF4]" />
      <Tooltip label="Copy link" side="bottom">
        <button
          aria-label="Copy profile link"
          onClick={() => {
            navigator.clipboard?.writeText(`https://${url}`).catch(() => {});
            toast("Profile link copied");
          }}
          className="grid size-7 place-items-center rounded-full text-ink-3 transition hover:bg-[#F1F5F9] hover:text-ink active:scale-95 cursor-pointer"
        >
          <Copy className="size-3.5" />
        </button>
      </Tooltip>
      <Tooltip label="Open live page" side="bottom">
        <button
          aria-label="Open profile page"
          onClick={() => navigate(`/${profile.username}`)}
          className="grid size-7 place-items-center rounded-full text-ink-3 transition hover:bg-[#F1F5F9] hover:text-ink active:scale-95 cursor-pointer"
        >
          <ExternalLink className="size-3.5" />
        </button>
      </Tooltip>
    </div>
  );
});

export function PageHeader({
  title,
  sub,
  actions,
}: {
  title: ReactNode;
  sub?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.03em] text-ink sm:text-[30px]">
          {title}
        </h1>
        {sub && <p className="mt-1 text-[14px] text-ink-3">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Pulso-inspired sleek floating dark icon rail for desktop */
const IconRail = memo(function IconRail({ section }: { section: string }) {
  const { user, logout, profile, links, isPro, isAdmin, toast } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [menuOpen]);

  const primaryIds = ["overview", "my-page", "links", "appearance", "analytics"];
  const secondaryIds = isAdmin ? ["upgrade", "settings", "admin"] : ["upgrade", "settings"];

  const renderItem = (id: string) => {
    const s = SECTIONS.find((x) => x.id === id)!;
    const active = section === s.id;
    return (
      <div key={s.id} className="group/rail relative flex justify-center">
        <button
          type="button"
          onClick={() => navigate(`/dashboard/${s.id}`)}
          aria-label={s.label}
          aria-current={active ? "page" : undefined}
          className={cx(
            "relative grid size-11 place-items-center rounded-2xl transition-[background-color,color,transform] duration-150 active:scale-95 cursor-pointer",
            active
              ? "bg-white text-[#0A1424] shadow-[0_6px_18px_-6px_rgba(255,255,255,0.45)]"
              : "text-white/55 hover:bg-white/10 hover:text-white",
          )}
        >
          <s.icon
            className={cx("size-[19px]", active && "text-[#0F766E]")}
            strokeWidth={active ? 2.2 : 1.8}
          />
          {s.id === "links" && links.length > 0 && (
            <span
              className={cx(
                "absolute -top-0.5 -right-0.5 grid min-w-[17px] h-[17px] place-items-center rounded-full px-1 font-mono text-[9.5px] font-bold",
                active ? "bg-[#14B8A6] text-white" : "bg-white/20 text-white",
              )}
            >
              {links.length}
            </span>
          )}
        </button>
        {/* Crisp right-side tooltip */}
        <span className="pointer-events-none absolute top-1/2 left-[calc(100%+12px)] z-50 -translate-y-1/2 whitespace-nowrap rounded-xl bg-[#0A1424] px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg ring-1 ring-white/10 transition-opacity duration-150 group-hover/rail:opacity-100">
          {s.label}
          {s.id === "upgrade" && (
            <span className="ml-1.5 text-[10px] font-mono text-[#5EEAD4]">
              {isPro ? "PRO" : "FREE"}
            </span>
          )}
        </span>
      </div>
    );
  };

  return (
    <div className="flex h-full flex-col items-center justify-between rounded-[28px] bg-[#0A1424] py-4 text-white shadow-[0_20px_50px_-20px_rgba(10,20,36,0.55)] ring-1 ring-white/10">
      {/* Top logo */}
      <button
        type="button"
        onClick={() => navigate("/")}
        aria-label="Shob Link home"
        className="grid size-11 place-items-center rounded-2xl bg-white/8 transition hover:bg-white/14 active:scale-95 cursor-pointer"
      >
        <LogoMark className="size-6" />
      </button>

      {/* Primary nav icons */}
      <nav className="flex flex-col items-center gap-1.5" aria-label="Dashboard navigation">
        {primaryIds.map(renderItem)}
        <span className="my-1.5 h-px w-6 bg-white/12" />
        {secondaryIds.map(renderItem)}
      </nav>

      {/* Bottom avatar with Pulso-style popover menu */}
      <div ref={popRef} className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Account menu"
          className="relative grid size-10 place-items-center rounded-full ring-2 ring-white/20 transition hover:ring-[#2DD4BF] active:scale-95 cursor-pointer"
        >
          <Avatar src={profile.avatar} alt={profile.name} size={36} />
          <span className="absolute right-0 bottom-0 size-2.5 rounded-full bg-[#14B8A6] ring-2 ring-[#0A1424]" />
        </button>

        {menuOpen && (
          <div className="animate-pop absolute bottom-0 left-[calc(100%+14px)] z-50 w-60 rounded-2xl border border-[#E4EAF2] bg-white p-2 text-ink shadow-[0_24px_60px_-16px_rgba(10,20,36,0.28)]">
            <div className="flex items-center gap-2.5 rounded-xl bg-[#F6F8FB] px-3 py-2.5">
              <Avatar src={profile.avatar} alt={profile.name} size={34} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-ink">{profile.name}</p>
                <p className="truncate text-[11px] text-ink-3">{user?.email}</p>
              </div>
              <span
                className={cx(
                  "shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase",
                  isPro ? "bg-[#E6FAF5] text-[#0F766E]" : "bg-[#EAF0F7] text-ink-3",
                )}
              >
                {isPro ? "Pro" : "Free"}
              </span>
            </div>

            <div className="mt-1.5 space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  navigate("/dashboard/my-page");
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-ink-2 transition hover:bg-[#F3F6FA] hover:text-ink cursor-pointer"
              >
                <UserRound className="size-4 text-ink-3" /> Your profile
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  navigate("/dashboard/settings");
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-ink-2 transition hover:bg-[#F3F6FA] hover:text-ink cursor-pointer"
              >
                <SettingsIcon className="size-4 text-ink-3" /> Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  navigate("/");
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-ink-2 transition hover:bg-[#F3F6FA] hover:text-ink cursor-pointer"
              >
                <ExternalLink className="size-4 text-ink-3" /> Back to site
              </button>
              <div className="my-1 h-px bg-[#EEF2F6]" />
              <button
                type="button"
                onClick={async () => {
                  setMenuOpen(false);
                  await logout();
                  toast("Logged out");
                  navigate("/");
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-coral transition hover:bg-coral-50 cursor-pointer"
              >
                <LogOut className="size-4" /> Log out
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

/** Mobile slide-out drawer with full labels */
const MobileDrawer = memo(function MobileDrawer({
  section,
  onNavigate,
}: {
  section: string;
  onNavigate: () => void;
}) {
  const { user, logout, profile, links, isPro, isAdmin, toast } = useApp();
  const go = (id: string) => {
    navigate(`/dashboard/${id}`);
    onNavigate();
  };
  const ids = isAdmin
    ? ["overview", "my-page", "links", "appearance", "analytics", "upgrade", "settings", "admin"]
    : ["overview", "my-page", "links", "appearance", "analytics", "upgrade", "settings"];

  return (
    <div className="flex h-full flex-col rounded-[26px] bg-[#0A1424] p-4 text-white shadow-2xl">
      <div className="flex h-12 shrink-0 items-center px-1">
        <button onClick={() => navigate("/")} aria-label="Shob Link home" className="cursor-pointer">
          <Logo tone="light" dot="#2DD4BF" />
        </button>
      </div>

      <button
        onClick={() => go("my-page")}
        className="mt-2 flex shrink-0 items-center gap-2.5 rounded-2xl bg-white/8 p-2.5 text-left transition hover:bg-white/12 cursor-pointer"
      >
        <Avatar src={profile.avatar} alt={profile.name} size={34} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold text-white">{profile.name}</span>
          <span className="block truncate font-mono text-[11px] text-white/60">
            /{profile.username}
          </span>
        </span>
      </button>

      <nav className="no-scrollbar mt-4 flex-1 space-y-1 overflow-y-auto overscroll-contain">
        {ids.map((id) => {
          const s = SECTIONS.find((x) => x.id === id)!;
          const active = section === s.id;
          return (
            <button
              key={s.id}
              onClick={() => go(s.id)}
              aria-current={active ? "page" : undefined}
              className={cx(
                "flex h-10 w-full items-center gap-3 rounded-xl px-3 text-[13.5px] transition-colors cursor-pointer",
                active
                  ? "bg-white font-semibold text-[#0A1424]"
                  : "text-white/75 hover:bg-white/10 hover:text-white",
              )}
            >
              <s.icon className={cx("size-4 shrink-0", active ? "text-[#0F766E]" : "text-white/60")} />
              <span>{s.label}</span>
              {s.id === "links" && (
                <span
                  className={cx(
                    "ml-auto rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold",
                    active ? "bg-[#E6FAF5] text-[#0F766E]" : "bg-white/15 text-white",
                  )}
                >
                  {links.length}
                </span>
              )}
              {s.id === "upgrade" && (
                <span
                  className={cx(
                    "ml-auto rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase",
                    isPro ? "bg-[#14B8A6]/25 text-[#5EEAD4]" : "bg-white/15 text-white/80",
                  )}
                >
                  {isPro ? "Pro" : "Free"}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-3 shrink-0 space-y-1.5 border-t border-white/12 pt-3">
        {user && (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-white/8 px-3 py-2">
            <p className="truncate text-[11px] text-white/75">{user.email}</p>
            <button
              onClick={async () => {
                await logout();
                toast("Logged out");
                navigate("/");
              }}
              className="shrink-0 text-[11px] font-semibold text-[#FDA4AF] hover:underline cursor-pointer"
            >
              Log out
            </button>
          </div>
        )}
        <button
          onClick={() => navigate("/")}
          className="flex h-9 w-full items-center gap-2 rounded-xl px-3 text-[12.5px] font-medium text-white/65 transition hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <LogOut className="size-3.5" /> Back to site
        </button>
      </div>
    </div>
  );
});

export default function Dashboard({ section }: { section: string }) {
  const { user, authLoading, profile, isPro, isAdmin } = useApp();
  const [drawer, setDrawer] = useState(false);
  const meta = SECTIONS.find((s) => s.id === section) ?? SECTIONS[0];

  useEffect(() => setDrawer(false), [section]);
  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawer]);

  if (authLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#F4F7FA]">
        <p className="text-sm text-ink-3">Loading your workspace...</p>
      </div>
    );
  }

  if (!user) {
    return <Auth initialMode="login" />;
  }

  let content: ReactNode;
  switch (meta.id) {
    case "my-page":
      content = <MyPage />;
      break;
    case "links":
      content = <Links />;
      break;
    case "appearance":
      content = <Appearance />;
      break;
    case "analytics":
      content = <Analytics />;
      break;
    case "settings":
      content = <Settings />;
      break;
    case "upgrade":
      content = <Upgrade />;
      break;
    case "admin":
      content = isAdmin ? <Admin /> : <Overview />;
      break;
    default:
      content = <Overview />;
  }

  const first = profile.name.split(" ")[0] || "Creator";

  return (
    <div className="relative min-h-[100dvh] lg:p-3.5 lg:pl-[96px]">
      {/* Calm coastal-aurora backdrop locked to 100lvh so mobile scroll never resizes it */}
      <div
        aria-hidden
        className="pointer-events-none fixed top-0 left-0 -z-10 h-[100lvh] w-full"
        style={{
          transform: "translateZ(0)",
          willChange: "transform",
          contain: "strict",
          background:
            "radial-gradient(64vw 60vh at 6% 4%, rgba(94, 234, 212, 0.72), transparent 62%), radial-gradient(60vw 58vh at 96% 8%, rgba(125, 211, 252, 0.72), transparent 62%), radial-gradient(52vw 52vh at 88% 86%, rgba(253, 186, 116, 0.58), transparent 64%), radial-gradient(48vw 48vh at 14% 94%, rgba(254, 240, 138, 0.52), transparent 64%), linear-gradient(155deg, #DDF6F4 0%, #E2EEFD 50%, #F8EEDF 100%)",
        }}
      />

      {/* Pulso-style floating slim dark icon rail (desktop) */}
      <aside className="fixed inset-y-3.5 left-3.5 z-40 hidden w-[68px] lg:block">
        <IconRail section={meta.id} />
      </aside>

      {/* Mobile slide-out drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 h-[100dvh] lg:hidden">
          <div className="absolute inset-0 bg-[#0A1424]/45" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-2 left-2 w-[272px] max-w-[82vw]">
            <button
              aria-label="Close menu"
              onClick={() => setDrawer(false)}
              className="absolute top-3.5 right-3.5 z-20 grid size-8 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="size-4" />
            </button>
            <MobileDrawer section={meta.id} onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      {/* Main airy Pulso canvas */}
      <div className="dash-canvas relative min-h-[100dvh] overflow-x-clip border border-white/80 bg-white/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_18px_45px_-26px_rgba(16,48,90,0.16)] lg:min-h-[calc(100vh-28px)] lg:rounded-[28px]">
        {/* Seamless Pulso top bar: always visible on Overview & mobile; hidden on desktop subpages so PageHeader owns the top row cleanly */}
        <header
          className={cx(
            "dash-header relative z-20 px-4 pt-3.5 pb-1.5 sm:px-7 lg:px-8 lg:pt-4 lg:pb-2",
            meta.id !== "overview" && "lg:hidden",
          )}
        >
          <div className="mx-auto flex h-11 max-w-[1360px] items-center justify-between gap-2.5 lg:h-12">
            {/* Left: Mobile menu + Clean greeting on Overview / Shob Link logo on mobile subpages */}
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                aria-label="Open menu"
                onClick={() => setDrawer(true)}
                className="grid size-9 shrink-0 place-items-center rounded-full bg-[#0A1424] text-white shadow-[0_6px_16px_-6px_rgba(10,20,36,0.45)] transition active:scale-95 lg:hidden cursor-pointer"
              >
                <Menu className="size-4" />
              </button>
              {meta.id === "overview" ? (
                <div className="flex min-w-0 items-center gap-2">
                  <h1 className="truncate text-[18px] font-bold tracking-[-0.03em] text-[#0A1424] sm:text-[22px] lg:text-[24px]">
                    Hi {first}
                  </h1>
                  {isPro && (
                    <span className="hidden items-center rounded-full border border-[#99F6E4] bg-[#E6FAF5] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0F766E] uppercase sm:inline-flex">
                      Pro
                    </span>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate("/dashboard/overview")}
                  className="lg:hidden cursor-pointer"
                  aria-label="Shob Link Overview"
                >
                  <Logo tone="ink" dot="#14B8A6" />
                </button>
              )}
            </div>

            {/* Right: Sleek floating pill action bar */}
            <div className="flex shrink-0 items-center gap-1 rounded-full border border-white/95 bg-white/92 p-1 shadow-[inset_0_1px_0_#fff,0_8px_24px_-12px_rgba(16,48,90,0.25)]">
              <button
                type="button"
                onClick={() => navigate("/dashboard/links?add=1")}
                className="inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-ink transition hover:bg-[#EEF3F8] active:scale-95 sm:px-3.5 cursor-pointer"
              >
                <Plus className="size-3.5 text-[#0F766E]" />
                <span>Add</span>
                <span className="hidden sm:inline">link</span>
              </button>
              <button
                type="button"
                onClick={() => navigate(`/${profile.username}`)}
                aria-label="View live page"
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#0A1424] px-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#16253E] active:scale-95 sm:px-3.5 cursor-pointer"
              >
                <Eye className="size-3.5 text-[#2DD4BF]" />
                <span className="hidden sm:inline">View page</span>
              </button>
            </div>
          </div>
        </header>

        <main
          className={cx(
            "mx-auto max-w-[1360px] px-4 pb-28 sm:px-7 lg:px-8 lg:pb-12",
            meta.id === "overview" ? "pt-4" : "pt-3 lg:pt-7",
          )}
        >
          <div key={meta.id} className="dash-view-in">
            {content}
          </div>
        </main>
      </div>

      {/* Mobile floating Pulso-style 5-tab bottom dock */}
      <nav className="dash-mobile-nav pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(10px,env(safe-area-inset-bottom))] lg:hidden">
        <div className="pointer-events-auto mx-auto grid max-w-md grid-cols-5 gap-1 rounded-[22px] border border-white/10 bg-[#0A1424]/96 p-1.5 shadow-[0_14px_34px_-12px_rgba(10,20,36,0.55)]">
          {SECTIONS.filter((s) =>
            ["overview", "my-page", "links", "appearance", "analytics"].includes(s.id),
          ).map((s) => {
            const active = meta.id === s.id;
            return (
              <button
                key={s.id}
                onClick={() => navigate(`/dashboard/${s.id}`)}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex flex-col items-center justify-center gap-0.5 rounded-2xl py-2 text-[10px] font-medium transition-colors active:scale-95 cursor-pointer",
                  active
                    ? "bg-white font-semibold text-[#0A1424] shadow-xs"
                    : "text-white/65 hover:text-white",
                )}
              >
                <s.icon
                  className={cx("size-[17px]", active ? "text-[#0F766E]" : "text-white/70")}
                  strokeWidth={active ? 2.2 : 1.8}
                />
                <span className="truncate max-w-full px-1">
                  {s.id === "appearance" ? "Style" : s.id === "my-page" ? "Page" : s.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
