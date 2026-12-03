import { memo, useEffect, useState, type ReactNode } from "react";
import {
  BarChart3,
  ChevronsUpDown,
  Copy,
  Crown,
  ExternalLink,
  Eye,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Palette,
  Settings as SettingsIcon,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { navigate, useApp } from "../../store";
import { Logo } from "../../components/icons";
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
        "dash-url-pill flex h-10 items-center gap-1 rounded-full border border-[#DCE5F1] bg-white/92 pr-1.5 pl-3.5 shadow-[0_4px_16px_-10px_rgba(16,48,90,0.2),inset_0_1px_0_#fff] transition hover:border-[#BFD0E4]",
        className,
      )}
    >
      <span className="mr-1.5 size-2 shrink-0 rounded-full bg-[#10B981] ring-4 ring-[#10B981]/15" />
      <span
        className={cx(
          "truncate font-mono text-[12.5px] text-ink-3",
          compact ? "min-w-0 flex-1" : "max-w-[210px]",
        )}
      >
        shoblink.me/<span className="font-semibold text-ink">{profile.username}</span>
      </span>
      <span className="mx-1 h-4 w-px bg-[#E2EAF4]" />
      <Tooltip label="Copy link" side="bottom">
        <button
          aria-label="Copy profile link"
          onClick={() => {
            navigator.clipboard?.writeText(`https://${url}`).catch(() => {});
            toast("Profile link copied");
          }}
          className="grid size-7 place-items-center rounded-full text-ink-3 transition hover:bg-[#EEF3F9] hover:text-ink active:scale-95 cursor-pointer"
        >
          <Copy className="size-3.5" />
        </button>
      </Tooltip>
      <Tooltip label="Open live page" side="bottom">
        <button
          aria-label="Open profile page"
          onClick={() => navigate(`/${profile.username}`)}
          className="grid size-7 place-items-center rounded-full text-ink-3 transition hover:bg-[#EEF3F9] hover:text-ink active:scale-95 cursor-pointer"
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
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.035em] text-ink sm:text-[32px]">
          {title}
        </h1>
        {sub && <p className="mt-1 text-[15px] text-ink-3">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const Sidebar = memo(function Sidebar({
  section,
  onNavigate,
}: {
  section: string;
  onNavigate?: () => void;
}) {
  const { user, logout, profile, links, isPro, isAdmin, toast } = useApp();
  const go = (id: string) => {
    navigate(`/dashboard/${id}`);
    onNavigate?.();
  };
  const groups: { label: string; ids: string[] }[] = [
    { label: "Studio", ids: ["overview", "my-page", "links", "appearance"] },
    { label: "Insights", ids: ["analytics"] },
    { label: "Account", ids: isAdmin ? ["upgrade", "settings", "admin"] : ["upgrade", "settings"] },
  ];
  return (
    <div className="dash-sidebar flex h-full flex-col rounded-[26px] border border-white/95 bg-white/95 px-3 pb-3 text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_16px_36px_-22px_rgba(16,48,90,0.18)]">
      <div className="flex h-14 shrink-0 items-center px-2">
        <button onClick={() => navigate("/")} aria-label="Shob Link home" className="cursor-pointer">
          <Logo tone="ink" dot="#14B8A6" />
        </button>
      </div>

      <button
        onClick={() => go("my-page")}
        className="flex shrink-0 items-center gap-2.5 rounded-2xl border border-[#E2EAF4] bg-white p-2 text-left shadow-[0_2px_10px_-6px_rgba(10,20,36,0.12)] transition hover:border-[#CBD5E1] cursor-pointer"
      >
        <Avatar src={profile.avatar} alt={profile.name} size={32} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold text-ink">
            {profile.name}
          </span>
          <span className="block truncate font-mono text-[11px] text-ink-3">
            /{profile.username}
          </span>
        </span>
        <ChevronsUpDown className="size-3.5 text-ink-4" />
      </button>

      <nav className="no-scrollbar mt-3.5 flex-1 space-y-3.5 overflow-y-auto overscroll-contain pr-0.5">
        {groups.map((g) => (
          <div key={g.label}>
            <p className="px-3 pb-1 text-[10.5px] font-semibold tracking-wide text-ink-4">
              {g.label}
            </p>
            <div className="space-y-0.5">
              {g.ids.map((id) => {
                const s = SECTIONS.find((x) => x.id === id)!;
                const active = section === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => go(s.id)}
                    aria-current={active ? "page" : undefined}
                    className={cx(
                      "flex h-9 w-full items-center gap-2.5 rounded-xl px-3 text-[13px] transition-[background-color,color,transform] duration-150 active:scale-[0.98] cursor-pointer",
                      active
                        ? "bg-[#0A1424] font-semibold text-white ring-1 ring-inset ring-white/10 shadow-[0_8px_18px_-8px_rgba(10,20,36,0.52)]"
                        : "text-ink-2 hover:bg-[#F3F6FA] hover:text-ink",
                    )}
                  >
                    <s.icon className={cx("size-4 shrink-0", active ? "text-[#2DD4BF]" : "text-ink-3")} />
                    {s.label}
                    {s.id === "links" && (
                      <span
                        className={cx(
                          "ml-auto rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold",
                          active ? "bg-white/15 text-white" : "bg-[#EAF0F7] text-ink-3",
                        )}
                      >
                        {links.length}
                      </span>
                    )}
                    {s.id === "upgrade" && (
                      <span
                        className={cx(
                          "ml-auto rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase",
                          isPro
                            ? "bg-[#14B8A6]/20 text-[#0F766E]"
                            : active
                              ? "bg-white/15 text-white"
                              : "bg-[#EAF0F7] text-ink-3",
                        )}
                      >
                        {isPro ? "Pro" : "Free"}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-2 shrink-0 space-y-1.5 border-t border-[#E2EAF4]/80 pt-2.5">
        {user && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E2EAF4] bg-[#F8FAFC] px-2.5 py-2">
            <p className="truncate text-[11px] font-medium text-ink">{user.email}</p>
            <button
              onClick={async () => {
                await logout();
                toast("Logged out");
                navigate("/");
              }}
              className="shrink-0 text-[11px] font-semibold text-coral hover:underline cursor-pointer"
            >
              Log out
            </button>
          </div>
        )}
        <button
          onClick={() => navigate("/")}
          className="flex h-8 w-full items-center gap-2 rounded-xl px-2.5 text-[12.5px] font-medium text-ink-3 transition hover:bg-[#F3F6FA] hover:text-ink cursor-pointer"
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
      <div className="grid min-h-screen place-items-center bg-paper">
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

  return (
    <div className="relative min-h-[100dvh] lg:p-3.5 lg:pl-[284px]">
      {/* Fixed full-page coastal aurora gradient (locked to 100lvh so mobile URL bar never resizes it) */}
      <div
        aria-hidden
        className="pointer-events-none fixed top-0 left-0 -z-10 h-[100lvh] w-full"
        style={{
          transform: "translateZ(0)",
          willChange: "transform",
          contain: "strict",
          background:
            "radial-gradient(62vw 58vh at 6% 4%, rgba(143, 240, 224, 0.72), transparent 62%), radial-gradient(58vw 56vh at 96% 8%, rgba(156, 207, 255, 0.72), transparent 62%), radial-gradient(48vw 50vh at 88% 82%, rgba(255, 208, 176, 0.58), transparent 64%), radial-gradient(46vw 48vh at 14% 92%, rgba(255, 240, 184, 0.55), transparent 64%), linear-gradient(160deg, #E8F5F6 0%, #EAF2FB 50%, #F4F0F7 100%)",
        }}
      />
      <aside className="fixed inset-y-3.5 left-3.5 z-40 hidden w-[256px] lg:block">
        <Sidebar section={meta.id} />
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-50 h-[100dvh] lg:hidden">
          <div className="absolute inset-0 bg-[#0A1424]/40" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-2 left-2 w-[272px] max-w-[82vw]">
            <button
              aria-label="Close menu"
              onClick={() => setDrawer(false)}
              className="absolute top-3.5 right-3.5 z-20 grid size-8 place-items-center rounded-full text-ink-3 hover:bg-black/[.06] hover:text-ink cursor-pointer"
            >
              <X className="size-4" />
            </button>
            <Sidebar section={meta.id} onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <div className="dash-canvas relative min-h-screen overflow-x-clip border border-white/80 bg-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.88),0_16px_36px_-22px_rgba(16,48,90,0.15)] lg:min-h-[calc(100vh-28px)] lg:rounded-[28px]">
        <header className="dash-header sticky top-0 z-30 border-b border-white/85 bg-white/92 shadow-[0_6px_20px_-16px_rgba(16,48,90,0.16),inset_0_1px_0_rgba(255,255,255,0.95)] lg:rounded-t-[28px]">
          <div className="flex h-[68px] items-center gap-3 px-4 sm:px-7">
            <button
              aria-label="Open menu"
              onClick={() => setDrawer(true)}
              className="-ml-1 grid size-10 place-items-center rounded-xl border border-[#DCE5F1] bg-white/80 text-ink shadow-xs transition hover:bg-white lg:hidden cursor-pointer"
            >
              <Menu className="size-5" />
            </button>

            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="hidden size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#0A1424] to-[#17345E] text-[#2DD4BF] shadow-[0_8px_18px_-8px_rgba(10,20,36,0.65)] sm:grid">
                <meta.icon className="size-4" />
              </span>
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-[15.5px] font-semibold tracking-[-0.02em] text-ink">
                  {meta.title}
                </span>
                {isPro && (
                  <span className="hidden items-center gap-1 rounded-full bg-gradient-to-r from-[#0F766E]/15 to-[#0EA5E9]/15 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#0F766E] uppercase ring-1 ring-[#14B8A6]/25 sm:inline-flex">
                    <Crown className="size-2.5 text-[#0F766E]" /> Pro
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <UrlPill className="hidden md:flex" />
              {!isPro && (
                <button
                  type="button"
                  onClick={() => navigate("/dashboard/upgrade")}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0A1424] via-[#122645] to-[#0F766E] px-4 text-xs font-semibold text-white shadow-[0_10px_24px_-10px_rgba(15,118,110,0.7)] ring-1 ring-white/15 transition hover:scale-[1.03] active:scale-95 cursor-pointer"
                >
                  <Crown className="size-3.5 text-[#FBBF24]" />
                  <span>Get Pro</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate(`/${profile.username}`)}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0A1424] px-4 text-xs font-semibold text-white shadow-[0_10px_24px_-10px_rgba(10,20,36,0.55)] transition hover:-translate-y-0.5 hover:bg-[#15253E] active:scale-95 cursor-pointer"
              >
                <Eye className="size-3.5 text-[#2DD4BF]" />
                <span className="hidden sm:inline">View page</span>
              </button>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1280px] px-4 pt-7 pb-28 sm:px-7 lg:px-9 lg:pb-12">
          <div key={meta.id} className="dash-view-in">
            {content}
          </div>
        </main>
      </div>

      {/* Mobile tab bar */}
      <nav className="dash-mobile-nav fixed inset-x-0 bottom-0 z-40 border-t border-[#DCE5F1] bg-white/98 px-1.5 pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_-10px_rgba(16,48,90,0.12)] lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-6 gap-0.5">
          {SECTIONS.filter((s) =>
            ["overview", "my-page", "links", "appearance", "analytics", "upgrade"].includes(s.id),
          ).map((s) => {
            const active = meta.id === s.id;
            return (
              <button
                key={s.id}
                onClick={() => navigate(`/dashboard/${s.id}`)}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] transition active:scale-95 cursor-pointer",
                  active
                    ? "bg-[#0A1424] font-semibold text-white shadow-xs"
                    : "text-ink-3 hover:text-ink",
                )}
              >
                <s.icon className={cx("size-[18px]", active && "text-[#2DD4BF]")} />
                <span className="truncate max-w-full px-0.5">{s.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
