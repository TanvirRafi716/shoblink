import { useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Check,
  Eye,
  ImagePlus,
  Image as ImageIcon,
  LayoutTemplate,
  Lock,
  MousePointerClick,
  Palette,
  Pipette,
  RotateCcw,
  Shuffle,
  Type,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { PageHeader } from "./Dashboard";
import { navigate, useApp } from "../../store";
import { compressImageFile } from "../../lib/image";
import { validateHandle } from "../../lib/handles";
import { COLOR_SWATCHES, FONTS, GRADIENT_PRESETS, THEMES, themeById } from "../../data/themes";
import { AVATARS, COVERS } from "../../data/images";
import { PLATFORMS, PlatformIcon } from "../../components/icons";
import { ProfilePhone, ThemeSwatchPreview, buttonCss, profileBg } from "../../components/profile";
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  Tabs,
  Textarea,
  Toggle,
  Tooltip,
  cx,
} from "../../components/ui";
import type { BgMode, ButtonShape, ButtonStyle, Layout, Platform } from "../../types";

type Tab = "themes" | "profile" | "background" | "buttons" | "text" | "layout";
const TABS: { id: Tab; label: string; icon: typeof Palette }[] = [
  { id: "themes", label: "Themes", icon: Palette },
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "background", label: "Background", icon: ImageIcon },
  { id: "buttons", label: "Buttons", icon: MousePointerClick },
  { id: "text", label: "Fonts & text", icon: Type },
  { id: "layout", label: "Layout", icon: LayoutTemplate },
];

export default function Appearance() {
  const { profile, links, showBranding, applyTheme, toast } = useApp();
  const [tab, setTab] = useState<Tab>("themes");
  const theme = themeById(profile.themeId);

  return (
    <div>
      <PageHeader title="Appearance" />
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          <Tabs
            variant="underline"
            value={tab}
            onChange={setTab}
            items={TABS.map((t) => ({
              value: t.id,
              label: t.label,
              icon: <t.icon className="size-4" />,
            }))}
          />

          <div key={tab} className="animate-fade-up mt-6">
            {tab === "themes" && <ThemesPanel />}
            {tab === "profile" && <ProfilePanel />}
            {tab === "background" && <BackgroundPanel />}
            {tab === "buttons" && <ButtonsPanel />}
            {tab === "text" && <TextPanel />}
            {tab === "layout" && <LayoutPanel />}
          </div>
        </div>

        <div id="appearance-live-preview">
          <Card className="overflow-hidden xl:sticky xl:top-20">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[14px] font-medium">
                  <span className="size-1.5 animate-pulse rounded-full bg-mint" /> Live preview
                </p>
                <p className="truncate font-mono text-[11px] text-ink-3 uppercase">
                  {theme.name}
                  {profile.bgMode !== "theme" && " · custom"}
                </p>
              </div>
              <div className="flex gap-1">
                <Tooltip label="Reset to theme defaults" side="bottom">
                  <button
                    aria-label="Reset to theme defaults"
                    onClick={() => {
                      applyTheme(profile.themeId);
                      toast(`Reset to ${theme.name} defaults`);
                    }}
                    className="grid size-8 place-items-center rounded-full text-ink-3 transition hover:bg-black/[.05] hover:text-ink"
                  >
                    <RotateCcw className="size-4" />
                  </button>
                </Tooltip>
                <Button size="sm" variant="dark" onClick={() => navigate(`/${profile.username}`)}>
                  Open <ArrowUpRight className="size-3.5" />
                </Button>
              </div>
            </div>
            <div className="flex justify-center bg-paper px-5 py-8">
              <ProfilePhone
                profile={profile}
                links={links}
                content={undefined}
                width={280}
                showBranding={showBranding}
                onLinkClick={(l) => toast(`Preview: “${l}”`)}
              />
            </div>
          </Card>
        </div>
      </div>

      {/* Quick jump to live preview on mobile/tablet */}
      <button
        type="button"
        onClick={() =>
          document
            .getElementById("appearance-live-preview")
            ?.scrollIntoView({ behavior: "smooth", block: "center" })
        }
        className="fixed right-4 bottom-20 z-30 inline-flex h-11 items-center gap-2 rounded-full bg-[#0A1424] px-4 text-xs font-semibold text-white shadow-[0_12px_30px_-8px_rgba(10,20,36,0.6)] active:scale-95 transition xl:hidden cursor-pointer"
      >
        <Eye className="size-4 text-[#2DD4BF]" /> Preview
      </button>
    </div>
  );
}

function Panel({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-[16px] font-semibold tracking-tight">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[13px] text-ink-3">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </Card>
  );
}

// ---------- Themes ----------
function ThemesPanel() {
  const { profile, applyTheme, isPro, toast } = useApp();
  const pick = (id: string) => {
    if (!isPro && id !== "aurora") {
      toast("Free plan includes 1 theme — redeem a Pro coupon to unlock all themes");
      navigate("/dashboard/upgrade");
      return;
    }
    applyTheme(id);
    const t = themeById(id);
    toast(`${t.name} applied`);
  };
  return (
    <Panel
      title="Profile themes"
      action={
        isPro ? (
          <Button
            size="sm"
            variant="soft"
            onClick={() => {
              const others = THEMES.filter((t) => t.id !== profile.themeId);
              pick(others[Math.floor(Math.random() * others.length)].id);
            }}
          >
            <Shuffle className="size-3.5" /> Surprise me
          </Button>
        ) : (
          <Button size="sm" variant="dark" onClick={() => navigate("/dashboard/upgrade")}>
            <Lock className="size-3.5" /> Unlock all themes
          </Button>
        )
      }
    >
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-4">
        {THEMES.map((t) => {
          const active = profile.themeId === t.id && profile.bgMode === "theme";
          const locked = !isPro && t.id !== "aurora";
          return (
            <button
              key={t.id}
              onClick={() => pick(t.id)}
              aria-pressed={active}
              className={cx(
                "group overflow-hidden rounded-2xl text-left transition hover:-translate-y-1 cursor-pointer",
                active ? "ring-2 ring-ink ring-offset-2" : "ring-1 ring-line hover:shadow-lift",
              )}
            >
              <div className="relative">
                <ThemeSwatchPreview themeId={t.id} className="h-48" />
                {active && (
                  <span className="absolute top-2.5 right-2.5 grid size-6 place-items-center rounded-full bg-ink text-white">
                    <Check className="size-4" strokeWidth={3} />
                  </span>
                )}
                {locked && (
                  <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-[#0A1424]/85 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
                    <Lock className="size-2.5" /> Pro
                  </span>
                )}
                {t.tag && (
                  <span
                    className={cx(
                      "absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      t.tag === "New"
                        ? "bg-[#14B8A6] text-white"
                        : "bg-white/90 text-ink shadow-xs",
                    )}
                  >
                    {t.tag}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between bg-white px-3.5 py-2.5">
                <p className="text-sm font-semibold text-ink">{t.name}</p>
                <div className="flex -space-x-1">
                  {t.swatch.slice(0, 3).map((hex, i) => (
                    <span
                      key={i}
                      style={{ backgroundColor: hex }}
                      className="size-3 rounded-full ring-1 ring-black/15"
                    />
                  ))}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}

// ---------- Profile ----------
function ProfilePanel() {
  const { profile, profileError, updateProfile, isPro, toast } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const avatars = [
    AVATARS.maya,
    AVATARS.ava,
    AVATARS.sofia,
    AVATARS.zara,
    AVATARS.leo,
    AVATARS.marcus,
    AVATARS.kai,
  ];
  const allSocials: Platform[] = [
    "instagram",
    "youtube",
    "tiktok",
    "x",
    "facebook",
    "linkedin",
    "github",
    "spotify",
    "twitch",
    "dribbble",
    "email",
    "website",
  ];
  const toggleSocial = (p: Platform) => {
    if (!isPro && !profile.socials.includes(p) && profile.socials.length >= 2) {
      toast("Free plan allows up to 2 social icons — redeem a Pro coupon for unlimited");
      navigate("/dashboard/upgrade");
      return;
    }
    updateProfile({
      socials: profile.socials.includes(p)
        ? profile.socials.filter((s) => s !== p)
        : [...profile.socials, p],
    });
  };

  const updateSocialUrl = (p: Platform, url: string) =>
    updateProfile({
      socialLinks: {
        ...(profile.socialLinks ?? {}),
        [p]: url,
      },
    });

  return (
    <div className="space-y-5">
      <Panel title="Profile photo">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative mx-auto shrink-0 sm:mx-0">
            {profile.avatar ? (
              <img
                src={profile.avatar}
                alt="Current profile photo"
                className="size-24 rounded-full object-cover ring-1 ring-line"
              />
            ) : (
              <div className="grid size-24 place-items-center rounded-full bg-gradient-to-br from-[#0ea5e9] to-[#14b8a6] text-2xl font-bold text-white ring-1 ring-line">
                {(profile.name || profile.username || "S").slice(0, 2).toUpperCase()}
              </div>
            )}
            <button
              aria-label="Upload photo"
              onClick={() => fileRef.current?.click()}
              className="absolute -right-1 -bottom-1 grid size-8 place-items-center rounded-full bg-ink text-white ring-4 ring-white transition hover:scale-110"
            >
              <Upload className="size-4" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                try {
                  const dataUrl = await compressImageFile(f, 400, 0.84);
                  updateProfile({ avatar: dataUrl });
                  toast("Profile photo updated");
                } catch {
                  toast("Could not process image — try a JPG or PNG");
                }
              }}
            />
          </div>
          <div className="flex-1">
            <p className="mb-2 font-mono text-[11px] tracking-[.06em] text-ink-3 uppercase">
              Or pick a sample
            </p>
            <div className="flex flex-wrap gap-2">
              {avatars.map((a) => (
                <button
                  key={a}
                  onClick={() => updateProfile({ avatar: a })}
                  aria-pressed={profile.avatar === a}
                  className={cx(
                    "rounded-full transition hover:scale-105",
                    profile.avatar === a ? "ring-2 ring-ink ring-offset-2" : "",
                  )}
                >
                  <img src={a} alt="" className="size-12 rounded-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </Panel>
      <Panel title="Details">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Display name">
            <Input
              value={profile.name}
              maxLength={40}
              onChange={(e) => updateProfile({ name: e.target.value })}
            />
          </Field>
          <Field label="Username">
            <Input
              prefix="shoblink.me/"
              value={profile.username}
              onChange={(e) =>
                updateProfile({
                  username: e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 30),
                })
              }
            />
            {(validateHandle(profile.username) || profileError) && (
              <p className="mt-1.5 text-xs font-medium text-coral">
                {validateHandle(profile.username) || profileError}
              </p>
            )}
          </Field>
          <Field label="Bio" hint={`${profile.bio.length}/160`} className="sm:col-span-2">
            <Textarea
              rows={3}
              maxLength={160}
              value={profile.bio}
              onChange={(e) => updateProfile({ bio: e.target.value })}
              placeholder="Tell visitors who you are and what you do"
            />
          </Field>
          <div className="flex items-center justify-between rounded-2xl border border-line p-3.5 sm:col-span-2">
            <div>
              <p className="text-sm font-medium">Verified badge</p>
              <p className="text-xs text-ink-3">Show a check next to your name</p>
            </div>
            <Toggle
              checked={!!profile.verified}
              onChange={(v) => {
                if (!isPro && v) {
                  toast("Verified badge requires Pro — redeem a coupon to unlock");
                  navigate("/dashboard/upgrade");
                  return;
                }
                updateProfile({ verified: v });
              }}
              label="Verified badge"
            />
          </div>
        </div>
      </Panel>
      <Panel title="Social icons & links">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {allSocials.map((p) => {
            const on = profile.socials.includes(p);
            return (
              <button
                key={p}
                type="button"
                onClick={() => toggleSocial(p)}
                aria-pressed={on}
                className={cx(
                  "flex items-center gap-2.5 rounded-xl border p-2.5 text-left text-sm font-medium transition cursor-pointer",
                  on
                    ? "border-transparent bg-paper text-ink ring-2 ring-ink"
                    : "border-line bg-white text-ink-2 hover:border-[#d6d4cd]",
                )}
              >
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-white"
                  style={{ background: PLATFORMS[p].color }}
                >
                  <PlatformIcon platform={p} className="size-4" />
                </span>
                <span className="flex-1 truncate">{PLATFORMS[p].label}</span>
                <span
                  className={cx(
                    "grid size-5 shrink-0 place-items-center rounded-full",
                    on ? "bg-ink text-white" : "ring-1 ring-line",
                  )}
                >
                  {on && <Check className="size-3" strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>

        {profile.socials.length > 0 && (
          <div className="mt-5 space-y-2.5 border-t border-line pt-5">
            {profile.socials.map((p) => {
              const placeholder =
                p === "email"
                  ? "you@email.com"
                  : p === "website"
                    ? "https://yourwebsite.com"
                    : `https://${PLATFORMS[p].domain}${profile.username || "username"}`;
              return (
                <div key={p} className="flex items-center gap-2.5">
                  <span
                    className="grid size-9 shrink-0 place-items-center rounded-xl text-white"
                    style={{ background: PLATFORMS[p].color }}
                    title={PLATFORMS[p].label}
                  >
                    <PlatformIcon platform={p} className="size-4" />
                  </span>
                  <Input
                    type={p === "email" ? "email" : "url"}
                    placeholder={placeholder}
                    value={profile.socialLinks?.[p] ?? ""}
                    onChange={(e) => updateSocialUrl(p, e.target.value)}
                    className="flex-1"
                  />
                  <button
                    type="button"
                    aria-label={`Remove ${PLATFORMS[p].label}`}
                    onClick={() => toggleSocial(p)}
                    className="grid size-9 shrink-0 place-items-center rounded-xl text-ink-3 transition hover:bg-black/[.05] hover:text-ink cursor-pointer"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Panel>
    </div>
  );
}

// ---------- Background ----------
function BackgroundPanel() {
  const { profile, updateProfile, isPro, toast } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const images = [
    COVERS.pinkSky,
    COVERS.gradientCool,
    COVERS.gradientWarm,
    COVERS.mountains,
    COVERS.cafe,
    COVERS.stage,
    COVERS.gaming,
    COVERS.sunbeams,
  ];
  const g = profile.gradient;
  return (
    <div className="space-y-5">
      <Panel title="Background type">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(
            [
              ["theme", "Theme", themeById(profile.themeId).bg],
              [
                "gradient",
                "Gradient",
                `linear-gradient(${g.angle}deg, ${g.from}, ${g.via}, ${g.to})`,
              ],
              ["image", "Image", `url(${profile.bgImage}) center/cover`],
              ["solid", "Solid", profile.solid],
            ] as [BgMode, string, string][]
          ).map(([m, label, bg]) => (
            <button
              key={m}
              onClick={() => {
                if (!isPro && m !== "theme") {
                  toast("Custom backgrounds require Pro — redeem a coupon to unlock");
                  navigate("/dashboard/upgrade");
                  return;
                }
                updateProfile({ bgMode: m });
              }}
              aria-pressed={profile.bgMode === m}
              className={cx(
                "overflow-hidden rounded-2xl text-left transition hover:-translate-y-0.5",
                profile.bgMode === m ? "ring-2 ring-ink ring-offset-2" : "ring-1 ring-line",
              )}
            >
              <div className="h-20" style={{ background: bg }} />
              <p className="flex items-center justify-between bg-white px-3 py-2 text-sm font-medium">
                {label}{" "}
                {profile.bgMode === m && <Check className="size-4 text-ink" strokeWidth={3} />}
              </p>
            </button>
          ))}
        </div>
      </Panel>

      {profile.bgMode === "gradient" && (
        <Panel title="Gradient">
          <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-8">
            {GRADIENT_PRESETS.map((p, i) => (
              <button
                key={i}
                aria-label={`Gradient preset ${i + 1}`}
                onClick={() => updateProfile({ gradient: p })}
                className={cx(
                  "aspect-square rounded-2xl transition hover:scale-105",
                  JSON.stringify(p) === JSON.stringify(g)
                    ? "ring-2 ring-ink ring-offset-2"
                    : "ring-1 ring-line",
                )}
                style={{
                  background: `linear-gradient(${p.angle}deg, ${p.from}, ${p.via}, ${p.to})`,
                }}
              />
            ))}
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {(["from", "via", "to"] as const).map((k) => (
              <label
                key={k}
                className="flex items-center gap-3 rounded-2xl border border-line p-2.5"
              >
                <span
                  className="relative size-10 shrink-0 overflow-hidden rounded-xl ring-1 ring-line"
                  style={{ background: g[k] }}
                >
                  <input
                    type="color"
                    aria-label={`Gradient ${k} color`}
                    value={g[k]}
                    onChange={(e) => updateProfile({ gradient: { ...g, [k]: e.target.value } })}
                    className="absolute inset-0 size-full cursor-pointer opacity-0"
                  />
                </span>
                <span>
                  <span className="block text-xs text-ink-3 capitalize">
                    {k === "via" ? "Middle" : k === "from" ? "Start" : "End"}
                  </span>
                  <span className="block font-mono text-sm font-semibold uppercase">{g[k]}</span>
                </span>
              </label>
            ))}
          </div>
          <div className="mt-5">
            <div className="mb-2 flex justify-between text-[13px] font-semibold text-ink-2">
              Angle <span className="font-mono text-ink-3">{g.angle}°</span>
            </div>
            <input
              type="range"
              min={0}
              max={360}
              value={g.angle}
              onChange={(e) => updateProfile({ gradient: { ...g, angle: Number(e.target.value) } })}
              className="w-full accent-ink"
              aria-label="Gradient angle"
            />
          </div>
        </Panel>
      )}

      {profile.bgMode === "image" && (
        <Panel title="Background image">
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
            {images.map((im) => (
              <button
                key={im}
                onClick={() => updateProfile({ bgImage: im, textColor: "#FFFFFF" })}
                aria-pressed={profile.bgImage === im}
                className={cx(
                  "aspect-[3/4] overflow-hidden rounded-2xl transition hover:scale-[1.03]",
                  profile.bgImage === im ? "ring-2 ring-ink ring-offset-2" : "ring-1 ring-line",
                )}
              >
                <img src={im} alt="" className="size-full object-cover" />
              </button>
            ))}
            <button
              onClick={() => fileRef.current?.click()}
              className="flex aspect-[3/4] flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-ink-4 text-sm font-medium text-ink-2 transition hover:bg-black/[.03]"
            >
              <ImagePlus className="size-6" /> Upload
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                try {
                  const dataUrl = await compressImageFile(f, 1080, 0.78);
                  updateProfile({ bgImage: dataUrl, textColor: "#FFFFFF" });
                  toast("Background image updated");
                } catch {
                  toast("Could not process image — try a JPG or PNG");
                }
              }}
            />
          </div>
        </Panel>
      )}

      {profile.bgMode === "solid" && (
        <Panel title="Solid color">
          <ColorRow
            value={profile.solid}
            onChange={(c) => updateProfile({ solid: c })}
            label="Background color"
          />
        </Panel>
      )}
    </div>
  );
}

function ColorRow({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (c: string) => void;
  label: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {COLOR_SWATCHES.map((c) => (
        <button
          key={c}
          aria-label={`${label} ${c}`}
          aria-pressed={value.toLowerCase() === c.toLowerCase()}
          onClick={() => onChange(c)}
          className={cx(
            "size-9 rounded-full ring-1 ring-black/10 transition hover:scale-110",
            value.toLowerCase() === c.toLowerCase() && "ring-2 ring-ink ring-offset-2",
          )}
          style={{ background: c }}
        />
      ))}
      <label className="relative grid size-9 cursor-pointer place-items-center rounded-full bg-[conic-gradient(from_0deg,#FF7B73,#FFB938,#22C79A,#477BFF,#7257F5,#FF4FA3,#FF7B73)] ring-1 ring-black/10 transition hover:scale-110">
        <span className="grid size-5 place-items-center rounded-full bg-white">
          <Pipette className="size-3 text-ink" />
        </span>
        <input
          type="color"
          aria-label={`Custom ${label}`}
          value={value.length === 7 ? value : "#7257f5"}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
      <span className="ml-1 rounded-md bg-black/[.04] px-2 py-1 font-mono text-xs text-ink-2 uppercase">
        {value}
      </span>
    </div>
  );
}

// ---------- Buttons ----------
function ButtonsPanel() {
  const { profile, updateProfile } = useApp();
  const styles: { id: ButtonStyle; label: string }[] = [
    { id: "fill", label: "Filled" },
    { id: "outline", label: "Outline" },
    { id: "soft", label: "Soft" },
    { id: "shadow", label: "Hard shadow" },
    { id: "glass", label: "Glass" },
  ];
  const shapes: { id: ButtonShape; label: string; r: number }[] = [
    { id: "pill", label: "Pill", r: 999 },
    { id: "rounded", label: "Rounded", r: 12 },
    { id: "square", label: "Square", r: 4 },
  ];
  return (
    <div className="space-y-5">
      <Panel title="Button style">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {styles.map((s) => (
            <button
              key={s.id}
              onClick={() => updateProfile({ buttonStyle: s.id })}
              aria-pressed={profile.buttonStyle === s.id}
              className={cx(
                "overflow-hidden rounded-2xl text-left transition hover:-translate-y-0.5",
                profile.buttonStyle === s.id ? "ring-2 ring-ink ring-offset-2" : "ring-1 ring-line",
              )}
            >
              <div
                className="flex h-24 items-center px-4"
                style={{ background: profileBg(profile) }}
              >
                <div
                  className="h-9 w-full"
                  style={{
                    ...buttonCss({ ...profile, buttonStyle: s.id }),
                    borderRadius:
                      profile.buttonShape === "pill"
                        ? 999
                        : profile.buttonShape === "rounded"
                          ? 10
                          : 4,
                  }}
                />
              </div>
              <p className="bg-white px-3 py-2 text-sm font-medium">{s.label}</p>
            </button>
          ))}
        </div>
      </Panel>
      <Panel title="Button shape">
        <div className="grid grid-cols-3 gap-3">
          {shapes.map((s) => (
            <button
              key={s.id}
              onClick={() => updateProfile({ buttonShape: s.id })}
              aria-pressed={profile.buttonShape === s.id}
              className={cx(
                "flex flex-col items-center gap-3 rounded-2xl border p-4 transition",
                profile.buttonShape === s.id
                  ? "border-transparent bg-paper ring-2 ring-ink"
                  : "border-line hover:border-[#d6d4cd]",
              )}
            >
              <span className="h-8 w-full bg-ink" style={{ borderRadius: s.r }} />
              <span className="text-sm font-medium">{s.label}</span>
            </button>
          ))}
        </div>
      </Panel>
      <Panel title="Button colors">
        <div className="space-y-5">
          <div>
            <p className="mb-2.5 text-[13px] font-medium text-ink-2">Button color</p>
            <ColorRow
              value={profile.buttonColor}
              onChange={(c) => updateProfile({ buttonColor: c })}
              label="Button color"
            />
          </div>
          <div>
            <p className="mb-2.5 text-[13px] font-medium text-ink-2">Button text color</p>
            <ColorRow
              value={profile.buttonText}
              onChange={(c) => updateProfile({ buttonText: c })}
              label="Button text color"
            />
          </div>
        </div>
      </Panel>
    </div>
  );
}

// ---------- Text ----------
function TextPanel() {
  const { profile, updateProfile } = useApp();
  return (
    <div className="space-y-5">
      <Panel title="Font">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {FONTS.map((f) => (
            <button
              key={f.id}
              onClick={() => updateProfile({ font: f.id })}
              aria-pressed={profile.font === f.id}
              className={cx(
                "group rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 cursor-pointer",
                profile.font === f.id
                  ? "border-transparent bg-paper ring-2 ring-ink"
                  : "border-line bg-white hover:border-[#d6d4cd]",
              )}
            >
              <div className="flex items-start justify-between">
                <span className="text-4xl leading-none text-ink" style={{ fontFamily: f.family }}>
                  Aa
                </span>
                <Badge tone={profile.font === f.id ? "brand" : "gray"}>{f.vibe}</Badge>
              </div>
              <p className="mt-3 text-sm font-medium">{f.label}</p>
            </button>
          ))}
        </div>
      </Panel>
      <Panel title="Text color">
        <ColorRow
          value={profile.textColor}
          onChange={(c) => updateProfile({ textColor: c })}
          label="Text color"
        />
      </Panel>
    </div>
  );
}

// ---------- Layout ----------
function LayoutPanel() {
  const { profile, updateProfile, isPro, toast } = useApp();
  const layouts: { id: Layout; label: string; desc: string }[] = [
    { id: "classic", label: "Classic", desc: "Centered avatar, stacked links" },
    { id: "banner", label: "Banner", desc: "Cover image with overlapping avatar" },
    { id: "split", label: "Split", desc: "Left-aligned header, editorial feel" },
    { id: "grid", label: "Grid", desc: "Links as tiles in two columns" },
  ];
  return (
    <div className="space-y-5">
      <Panel title="Page layout">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {layouts.map((l) => (
            <button
              key={l.id}
              onClick={() => {
                if (!isPro && l.id !== "classic") {
                  toast("Extra layouts require Pro — redeem a coupon to unlock");
                  navigate("/dashboard/upgrade");
                  return;
                }
                updateProfile({ layout: l.id });
              }}
              aria-pressed={profile.layout === l.id}
              className={cx(
                "overflow-hidden rounded-2xl text-left transition hover:-translate-y-1",
                profile.layout === l.id ? "ring-2 ring-ink ring-offset-2" : "ring-1 ring-line",
              )}
            >
              <div className="flex h-44 justify-center bg-paper pt-4">
                <LayoutSchematic layout={l.id} />
              </div>
              <div className="bg-white px-3.5 py-3">
                <p className="flex items-center justify-between text-sm font-medium">
                  {l.label}{" "}
                  {profile.layout === l.id && <Check className="size-4 text-ink" strokeWidth={3} />}
                </p>
                <p className="text-xs text-ink-3">{l.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </Panel>
      {profile.layout === "banner" && (
        <Panel title="Cover image">
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            {[
              COVERS.gradientWarm,
              COVERS.desk,
              COVERS.mountains,
              COVERS.cafe,
              COVERS.stage,
              COVERS.code,
            ].map((c) => (
              <button
                key={c}
                onClick={() => updateProfile({ cover: c })}
                aria-pressed={profile.cover === c}
                className={cx(
                  "aspect-video overflow-hidden rounded-xl",
                  profile.cover === c ? "ring-2 ring-ink ring-offset-2" : "ring-1 ring-line",
                )}
              >
                <img src={c} alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}

export function LayoutSchematic({ layout }: { layout: Layout }) {
  const bar = "rounded-full bg-line";
  return (
    <div className="flex h-full w-24 flex-col items-center overflow-hidden rounded-t-xl bg-white px-2.5 pt-2.5 shadow-soft ring-1 ring-line">
      {layout === "banner" && <div className="-mx-2.5 -mt-2.5 h-8 w-[calc(100%+20px)] bg-coral" />}
      {layout === "split" ? (
        <div className="flex w-full items-center gap-1.5">
          <span className="size-6 shrink-0 rounded-full bg-ink" />
          <span className="flex-1 space-y-1">
            <span className={cx("block h-1.5 w-full", bar)} />
            <span className={cx("block h-1 w-2/3", bar)} />
          </span>
        </div>
      ) : (
        <>
          <span
            className={cx(
              "size-7 rounded-full bg-ink ring-2 ring-white",
              layout === "banner" && "-mt-3.5",
            )}
          />
          <span className={cx("mt-1.5 h-1.5 w-12", bar)} />
          <span className={cx("mt-1 h-1 w-8", bar)} />
        </>
      )}
      {layout === "grid" ? (
        <div className="mt-2.5 grid w-full grid-cols-2 gap-1">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="h-7 rounded-md bg-brand-500" />
          ))}
        </div>
      ) : (
        <div className="mt-2.5 w-full space-y-1">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="block h-3.5 rounded-full bg-brand-500" />
          ))}
        </div>
      )}
    </div>
  );
}
