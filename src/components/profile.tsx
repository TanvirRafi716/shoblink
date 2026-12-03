import { memo, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowUpRight, BadgeCheck, Check, ChevronRight, Mail, Play, Star } from "lucide-react";
import type { EmailBlockConfig, LinkItem, ProfileConfig, ProfileContent } from "../types";
import { fontFamily, themeById } from "../data/themes";
import { LogoMark, PlatformIcon, PLATFORMS } from "./icons";
import { api, safeHref } from "../lib/api";
import { cx } from "./ui";

export function isLightColor(hex: string) {
  const h = hex.replace("#", "");
  if (h.length < 6) return true;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
}

export function profileBg(p: ProfileConfig): string {
  switch (p.bgMode) {
    case "gradient":
      return `linear-gradient(${p.gradient.angle}deg, ${p.gradient.from} 0%, ${p.gradient.via} 50%, ${p.gradient.to} 100%)`;
    case "image":
      return `linear-gradient(180deg, rgba(12,10,28,.25), rgba(12,10,28,.6)), url("${p.bgImage}") center/cover no-repeat`;
    case "solid":
      return p.solid;
    default:
      return themeById(p.themeId).bg;
  }
}

const mix = (c: string, pct: number) => `color-mix(in srgb, ${c} ${pct}%, transparent)`;

export function buttonCss(p: ProfileConfig): CSSProperties {
  const c = p.buttonColor;
  const tx = p.textColor;
  const lightText = isLightColor(tx);
  switch (p.buttonStyle) {
    case "fill":
      return { background: c, color: p.buttonText, boxShadow: "0 6px 16px -8px rgba(10,8,30,.35)" };
    case "outline":
      return { background: "transparent", color: tx, border: `2px solid ${c}` };
    case "soft":
      return { background: mix(c, 20), color: tx, border: `1px solid ${mix(c, 28)}` };
    case "shadow":
      return {
        background: c,
        color: p.buttonText,
        border: `2px solid ${tx}`,
        boxShadow: `4px 4px 0 ${tx}`,
      };
    case "glass":
      return {
        background: lightText ? "rgba(255,255,255,.16)" : "rgba(255,255,255,.62)",
        color: tx,
        border: lightText ? "1px solid rgba(255,255,255,.3)" : "1px solid rgba(255,255,255,.9)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
      };
  }
}

export function radius(p: ProfileConfig, compact?: boolean) {
  return p.buttonShape === "pill"
    ? 9999
    : p.buttonShape === "rounded"
      ? compact
        ? 14
        : 18
      : compact
        ? 5
        : 8;
}

interface ProfileViewProps {
  profile: ProfileConfig;
  links: LinkItem[];
  content?: ProfileContent;
  compact?: boolean;
  showBranding?: boolean;
  hideExtras?: boolean;
  maxLinks?: number;
  onLinkClick?: (label: string, link?: LinkItem) => void;
  className?: string;
  topInset?: number;
}

export function ProfileView({
  profile: p,
  links,
  content,
  compact,
  showBranding = true,
  hideExtras,
  maxLinks,
  onLinkClick,
  className,
  topInset = 0,
}: ProfileViewProps) {
  const text = p.textColor;
  const muted = mix(text, 72);
  const panel: CSSProperties = { background: mix(text, 8), border: `1px solid ${mix(text, 14)}` };
  const r = radius(p, compact);
  const cardR = Math.min(
    Math.max(typeof r === "number" ? r : 18, compact ? 14 : 20),
    compact ? 18 : 26,
  );
  const active = links.filter((l) => l.enabled);
  const featured = active.find((l) => l.featured);
  let rest = active.filter((l) => l !== featured);
  if (maxLinks !== undefined) rest = rest.slice(0, maxLinks);
  const click = (label: string, link?: LinkItem) => onLinkClick?.(label, link);
  const center = p.layout !== "split";

  const avatarSize = compact ? (p.layout === "split" ? 58 : 78) : p.layout === "split" ? 88 : 116;

  const initials = (p.name || p.username || "SL")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "S";

  const avatar = (
    <div className="relative shrink-0" style={{ width: avatarSize, height: avatarSize }}>
      {p.avatar ? (
        <img
          src={p.avatar}
          alt={p.name}
          className="size-full rounded-full object-cover"
          style={{
            boxShadow: `0 0 0 ${compact ? 3 : 4}px ${p.layout === "banner" ? "#fff" : mix(text, 22)}, 0 12px 30px -10px rgba(0,0,0,.4)`,
          }}
        />
      ) : (
        <div
          className="grid size-full place-items-center rounded-full bg-gradient-to-br from-[#0ea5e9] to-[#14b8a6] font-bold text-white"
          style={{
            fontSize: Math.round(avatarSize * 0.34),
            boxShadow: `0 0 0 ${compact ? 3 : 4}px ${p.layout === "banner" ? "#fff" : mix(text, 22)}, 0 12px 30px -10px rgba(0,0,0,.4)`,
          }}
        >
          {initials}
        </div>
      )}
    </div>
  );

  const nameBlock = (
    <div className={cx(center ? "text-center" : "min-w-0 text-left")}>
      <h1
        className={cx(
          "flex items-center gap-1.5 leading-tight font-bold tracking-tight",
          center && "justify-center",
          compact ? "text-[19px]" : "text-[28px] sm:text-[32px]",
        )}
        style={{ fontFamily: fontFamily(p.font), fontWeight: p.font === "instrument" ? 400 : 700 }}
      >
        <span className="truncate">{p.name || "Your name"}</span>
        {p.verified && (
          <BadgeCheck
            className={cx("shrink-0", compact ? "size-4" : "size-6")}
            style={{ color: text, fill: mix(text, 25) }}
          />
        )}
      </h1>
      <p
        className={cx("mt-0.5 font-medium", compact ? "text-[12px]" : "text-[15px]")}
        style={{ color: muted }}
      >
        @{p.username || "username"}
      </p>
    </div>
  );

  const bio = p.bio && (
    <p
      className={cx(
        "leading-relaxed",
        center ? "mx-auto text-center" : "text-left",
        compact
          ? "mt-2.5 max-w-[240px] text-[12px]"
          : "mt-4 max-w-[440px] text-[15px] sm:text-base",
      )}
      style={{ color: muted }}
    >
      {p.bio}
    </p>
  );

  const socials = p.socials.length > 0 && (
    <div
      className={cx(
        "flex flex-wrap gap-2",
        center ? "justify-center" : "justify-start",
        compact ? "mt-3.5" : "mt-6",
      )}
    >
      {p.socials.map((s) => {
        const directUrl = p.socialLinks?.[s]?.trim();
        const fallbackLink = links.find((l) => l.enabled && l.platform === s);
        const rawTarget = directUrl || fallbackLink?.url || "";
        const resolvedHref = rawTarget
          ? s === "email" && !rawTarget.toLowerCase().startsWith("mailto:")
            ? `mailto:${rawTarget}`
            : safeHref(rawTarget)
          : null;

        return (
          <button
            key={s}
            type="button"
            title={PLATFORMS[s].label}
            aria-label={PLATFORMS[s].label}
            onClick={() => {
              if (!compact && resolvedHref) {
                if (resolvedHref.startsWith("mailto:")) {
                  window.location.href = resolvedHref;
                } else {
                  window.open(resolvedHref, "_blank", "noopener,noreferrer");
                }
                return;
              }
              click(PLATFORMS[s].label, fallbackLink);
            }}
            className={cx(
              "grid place-items-center rounded-full transition hover:scale-110 active:scale-95 cursor-pointer",
              compact ? "size-8" : "size-11",
            )}
            style={{ background: mix(text, 12), color: text }}
          >
            <PlatformIcon platform={s} className={compact ? "size-[15px]" : "size-5"} />
          </button>
        );
      })}
    </div>
  );

  const sectionLabel = (children: ReactNode) => (
    <p
      className={cx(
        "mb-2.5 font-bold tracking-[.14em] uppercase",
        compact ? "text-[9px]" : "text-[11px]",
      )}
      style={{ color: muted }}
    >
      {children}
    </p>
  );

  return (
    <div
      className={cx("keep-profile-colors relative min-h-full w-full", className)}
      style={{
        background: profileBg(p),
        color: text,
        fontFamily: fontFamily(p.font === "instrument" ? "jakarta" : p.font),
      }}
    >
      <div
        className={cx("mx-auto w-full", compact ? "px-4 pb-6" : "max-w-[600px] px-5 pb-14 sm:px-6")}
        style={{ paddingTop: topInset }}
      >
        {/* Header */}
        {p.layout === "banner" ? (
          <div className={compact ? "-mx-4" : "pt-4"}>
            <div
              className={cx("overflow-hidden", compact ? "h-32" : "h-44 rounded-[28px] sm:h-56")}
            >
              <img src={p.cover} alt="" className="size-full object-cover" />
            </div>
            <div className={cx("flex flex-col items-center", compact ? "-mt-10 px-4" : "-mt-14")}>
              {avatar}
              <div className={compact ? "mt-2.5" : "mt-4"}>{nameBlock}</div>
            </div>
          </div>
        ) : p.layout === "split" ? (
          <div className={cx("flex items-center", compact ? "gap-3 pt-10" : "gap-5 pt-16")}>
            {avatar}
            {nameBlock}
          </div>
        ) : (
          <div className={cx("flex flex-col items-center", compact ? "pt-10" : "pt-16")}>
            {avatar}
            <div className={compact ? "mt-3" : "mt-5"}>{nameBlock}</div>
          </div>
        )}
        {bio}
        {socials}

        {/* Featured */}
        {featured && (
          <button
            onClick={() => click(featured.title, featured)}
            className={cx(
              "group relative block w-full overflow-hidden text-left transition hover:-translate-y-0.5",
              compact ? "mt-5" : "mt-8",
            )}
            style={{ borderRadius: cardR, ...(featured.thumbnail ? {} : buttonCss(p)) }}
          >
            {featured.thumbnail ? (
              <>
                <img
                  src={featured.thumbnail}
                  alt=""
                  className={cx(
                    "w-full object-cover transition duration-500 group-hover:scale-105",
                    compact ? "h-32" : "h-52 sm:h-60",
                  )}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <span
                  className={cx(
                    "absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/90 font-bold text-ink backdrop-blur",
                    compact ? "px-2 py-0.5 text-[9px]" : "px-2.5 py-1 text-[11px]",
                  )}
                >
                  <Star className={cx("fill-current", compact ? "size-2.5" : "size-3")} /> FEATURED
                </span>
                <span
                  className={cx(
                    "absolute top-3 right-3 grid place-items-center rounded-full bg-white/20 text-white backdrop-blur",
                    compact ? "size-7" : "size-9",
                  )}
                >
                  <PlatformIcon
                    platform={featured.platform}
                    className={compact ? "size-3.5" : "size-4"}
                  />
                </span>
                <div
                  className={cx("absolute inset-x-0 bottom-0 text-white", compact ? "p-3" : "p-5")}
                >
                  <p className={cx("leading-snug font-bold", compact ? "text-[13px]" : "text-lg")}>
                    {featured.title}
                  </p>
                  <p className={cx("mt-0.5 opacity-80", compact ? "text-[10px]" : "text-[13px]")}>
                    {featured.url}
                  </p>
                </div>
              </>
            ) : (
              <div className={cx("flex items-center gap-3", compact ? "p-3.5" : "p-5")}>
                <Star className="size-5 fill-current" />
                <span className={cx("flex-1 font-bold", compact ? "text-[13px]" : "text-lg")}>
                  {featured.title}
                </span>
                <ChevronRight className="size-5" />
              </div>
            )}
          </button>
        )}

        {/* Links */}
        {p.layout === "grid" ? (
          <div className={cx("grid grid-cols-2", compact ? "mt-3 gap-2" : "mt-4 gap-3")}>
            {rest.map((l) => (
              <button
                key={l.id}
                onClick={() => click(l.title, l)}
                className={cx(
                  "flex flex-col items-start justify-between text-left transition hover:-translate-y-0.5 active:scale-[.98]",
                  compact ? "h-[92px] p-3" : "h-36 p-4",
                )}
                style={{ ...buttonCss(p), borderRadius: Math.min(cardR, 22) }}
              >
                <span
                  className={cx(
                    "grid place-items-center overflow-hidden rounded-full",
                    compact ? "size-7" : "size-10",
                  )}
                  style={{ background: mix("currentColor", 14) }}
                >
                  {l.thumbnail ? (
                    <img src={l.thumbnail} alt="" className="size-full object-cover" />
                  ) : (
                    <PlatformIcon
                      platform={l.platform}
                      className={compact ? "size-3.5" : "size-5"}
                    />
                  )}
                </span>
                <span
                  className={cx(
                    "leading-snug font-semibold",
                    compact ? "text-[11px]" : "text-[15px]",
                  )}
                >
                  {l.title}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className={cx("flex flex-col", compact ? "mt-3 gap-2" : "mt-4 gap-3")}>
            {rest.map((l) => (
              <button
                key={l.id}
                onClick={() => click(l.title, l)}
                className={cx(
                  "group relative flex w-full items-center transition duration-200 hover:scale-[1.015] active:scale-[.985]",
                  compact ? "min-h-[44px] gap-2 px-1.5" : "min-h-[60px] gap-3 px-2",
                )}
                style={{ ...buttonCss(p), borderRadius: r }}
              >
                <span
                  className={cx(
                    "grid shrink-0 place-items-center overflow-hidden rounded-full",
                    compact ? "size-[30px]" : "size-11",
                  )}
                  style={{ background: mix("currentColor", 12) }}
                >
                  {l.thumbnail ? (
                    <img src={l.thumbnail} alt="" className="size-full object-cover" />
                  ) : (
                    <PlatformIcon
                      platform={l.platform}
                      className={compact ? "size-3.5" : "size-5"}
                    />
                  )}
                </span>
                <span
                  className={cx(
                    "flex-1 px-1 text-center leading-snug font-semibold",
                    compact ? "text-[12px]" : "text-[15px] sm:text-base",
                  )}
                >
                  {l.title}
                </span>
                <span
                  className={cx(
                    "grid shrink-0 place-items-center opacity-60 transition group-hover:opacity-100",
                    compact ? "size-[30px]" : "size-11",
                  )}
                >
                  <ArrowUpRight className={compact ? "size-3" : "size-4"} />
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Extras */}
        {!hideExtras && (p.featuredVideo?.url || content?.video) && (() => {
          const video = p.featuredVideo?.url
            ? {
                title: p.featuredVideo.title || "Featured video",
                thumb: p.featuredVideo.thumb,
                duration: "YouTube",
                views: "",
                url: p.featuredVideo.url,
              }
            : content!.video!;
          return (
          <div className={compact ? "mt-6" : "mt-10"}>
            {sectionLabel("Featured video")}
            <button
              onClick={() => {
                if (video.url && !compact) {
                  const href = safeHref(video.url);
                  if (href) {
                    window.open(href, "_blank", "noopener,noreferrer");
                    return;
                  }
                }
                click(video.title);
              }}
              className="group block w-full overflow-hidden text-left"
              style={{ ...panel, borderRadius: cardR }}
            >
              <div className="relative">
                {video.thumb ? (
                  <img
                    src={video.thumb}
                    alt={video.title}
                    className={cx("w-full object-cover", compact ? "h-28" : "h-56")}
                  />
                ) : (
                  <div
                    className={cx(
                      "w-full bg-gradient-to-br from-[#0A1424] to-[#1E293B]",
                      compact ? "h-28" : "h-56",
                    )}
                  />
                )}
                <div className="absolute inset-0 bg-black/20 transition group-hover:bg-black/30" />
                <span
                  className={cx(
                    "absolute top-1/2 left-1/2 grid -translate-1/2 place-items-center rounded-full bg-[#FF2D2D] text-white shadow-xl transition group-hover:scale-110",
                    compact ? "size-10" : "size-16",
                  )}
                >
                  <Play className={cx("fill-white", compact ? "size-4" : "size-6")} />
                </span>
                {video.duration && (
                  <span
                    className={cx(
                      "absolute right-2 bottom-2 rounded-md bg-black/75 font-bold text-white",
                      compact ? "px-1.5 py-0.5 text-[9px]" : "px-2 py-0.5 text-xs",
                    )}
                  >
                    {video.duration}
                  </span>
                )}
              </div>
              <div className={compact ? "p-2.5" : "p-4"}>
                <p
                  className={cx(
                    "leading-snug font-semibold",
                    compact ? "text-[11px]" : "text-[15px]",
                  )}
                >
                  {video.title}
                </p>
                <p
                  className={cx("mt-0.5", compact ? "text-[10px]" : "text-[13px]")}
                  style={{ color: muted }}
                >
                  {video.views ? `YouTube · ${video.views}` : "Watch on YouTube"}
                </p>
              </div>
            </button>
          </div>
          );
        })()}

        {!hideExtras && (() => {
          const gallery = p.feedGallery?.length ? p.feedGallery : content?.gallery;
          if (!gallery || gallery.length === 0) return null;
          return (
          <div className={compact ? "mt-6" : "mt-10"}>
            {sectionLabel("From my feed")}
            <div className="grid grid-cols-3 gap-2">
              {gallery.map((g, i) => (
                <button
                  key={i}
                  onClick={() => click("Feed photo")}
                  className="group aspect-[4/5] overflow-hidden"
                  style={{ borderRadius: Math.min(cardR, 18) }}
                >
                  <img
                    src={g}
                    alt=""
                    className="size-full object-cover transition duration-500 group-hover:scale-110"
                  />
                </button>
              ))}
            </div>
          </div>
          );
        })()}

        {!hideExtras && (() => {
          const products = p.products?.length ? p.products : content?.products;
          if (!products || products.length === 0) return null;
          return (
          <div className={compact ? "mt-6" : "mt-10"}>
            {sectionLabel("Shop my products")}
            <div className={cx("grid grid-cols-2", compact ? "gap-2" : "gap-3")}>
              {products.map((pr, idx) => (
                <div
                  key={pr.id || `${pr.name}-${idx}`}
                  className="overflow-hidden"
                  style={{ ...panel, borderRadius: cardR }}
                >
                  {pr.img ? (
                    <img
                      src={pr.img}
                      alt={pr.name}
                      className={cx("w-full object-cover", compact ? "h-20" : "h-40")}
                    />
                  ) : (
                    <div
                      className={cx(
                        "w-full bg-gradient-to-br from-[#0EA5E9]/30 to-[#14B8A6]/30",
                        compact ? "h-20" : "h-40",
                      )}
                    />
                  )}
                  <div className={compact ? "p-2" : "p-3.5"}>
                    <p
                      className={cx(
                        "truncate font-semibold",
                        compact ? "text-[10.5px]" : "text-sm",
                      )}
                    >
                      {pr.name}
                    </p>
                    <div
                      className={cx(
                        "flex items-center justify-between",
                        compact ? "mt-1.5" : "mt-3",
                      )}
                    >
                      <span className={cx("font-bold", compact ? "text-[11px]" : "text-base")}>
                        {pr.price}
                      </span>
                      <button
                        onClick={() => {
                          if (pr.url && !compact) {
                            const href = safeHref(pr.url);
                            if (href) {
                              window.open(href, "_blank", "noopener,noreferrer");
                              return;
                            }
                          }
                          click(pr.name);
                        }}
                        className={cx(
                          "font-bold transition hover:scale-105",
                          compact ? "px-2 py-1 text-[9px]" : "px-3.5 py-1.5 text-xs",
                        )}
                        style={{
                          ...buttonCss(p),
                          borderRadius: p.buttonShape === "square" ? 4 : 999,
                          boxShadow: "none",
                        }}
                      >
                        Buy
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          );
        })()}

        {!hideExtras && p.emailBlock?.enabled && (
          <EmailSignupBlock
            username={p.username}
            config={p.emailBlock}
            profile={p}
            panel={panel}
            cardR={cardR}
            muted={muted}
            text={text}
            compact={compact}
          />
        )}

        {showBranding && (
          <div className={cx("flex justify-center", compact ? "mt-6" : "mt-12")}>
            <span
              className={cx(
                "inline-flex items-center gap-1.5 rounded-full font-semibold",
                compact ? "px-2.5 py-1 text-[10px]" : "px-4 py-2 text-[13px]",
              )}
              style={{ background: mix(text, 10), border: `1px solid ${mix(text, 14)}` }}
            >
              Made with <LogoMark className={compact ? "size-3.5" : "size-5"} />{" "}
              <span className="font-bold">Shob Link</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- Email signup block (isolated state so typing never re-renders ProfileView) ----------
function EmailSignupBlock({
  username,
  config,
  profile: p,
  panel,
  cardR,
  muted,
  text,
  compact,
}: {
  username: string;
  config: EmailBlockConfig;
  profile: ProfileConfig;
  panel: CSSProperties;
  cardR: number;
  muted: string;
  text: string;
  compact?: boolean;
}) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = email.trim();
    if (!clean || !clean.includes("@")) {
      setErr("Enter a valid email address");
      return;
    }
    setErr(null);
    if (compact) {
      setDone(true);
      setEmail("");
      return;
    }
    setBusy(true);
    try {
      await api.subscribeEmail(username, clean);
      setDone(true);
      setEmail("");
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Could not subscribe");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={compact ? "mt-6" : "mt-10"}>
      <div
        className={compact ? "p-3" : "p-5"}
        style={{ ...panel, borderRadius: cardR }}
      >
        <div className="flex items-start gap-2.5">
          <span
            className={cx(
              "grid shrink-0 place-items-center rounded-full",
              compact ? "size-7" : "size-9",
            )}
            style={{ background: mix(text, 12), color: text }}
          >
            <Mail className={compact ? "size-3.5" : "size-4"} />
          </span>
          <div className="min-w-0 flex-1">
            <p className={cx("font-bold leading-snug", compact ? "text-[12px]" : "text-[16px]")}>
              {config.title || "Join my newsletter"}
            </p>
            {config.subtitle && (
              <p
                className={cx("mt-0.5 leading-snug", compact ? "text-[10px]" : "text-[13px]")}
                style={{ color: muted }}
              >
                {config.subtitle}
              </p>
            )}
          </div>
        </div>

        {done ? (
          <div
            className={cx(
              "mt-3 flex items-center gap-2 rounded-xl font-semibold",
              compact ? "px-2.5 py-2 text-[11px]" : "px-3.5 py-2.5 text-sm",
            )}
            style={{ background: mix(text, 10), color: text }}
          >
            <Check className={compact ? "size-3.5" : "size-4"} />
            <span>You’re subscribed! Thanks for joining.</span>
          </div>
        ) : (
          <form onSubmit={onSubmit} className={cx("mt-3 flex gap-2", compact ? "flex-col" : "flex-col sm:flex-row")}>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              aria-label="Email address"
              className={cx(
                "min-w-0 flex-1 outline-none",
                compact ? "h-8 px-2.5 text-[11px]" : "h-11 px-3.5 text-sm",
              )}
              style={{
                background: mix(text, 8),
                color: text,
                border: `1px solid ${mix(text, 18)}`,
                borderRadius: p.buttonShape === "square" ? 6 : 999,
              }}
            />
            <button
              type="submit"
              disabled={busy}
              className={cx(
                "shrink-0 font-bold transition hover:opacity-90 active:scale-[.98] disabled:opacity-60 cursor-pointer",
                compact ? "h-8 px-3 text-[11px]" : "h-11 px-5 text-sm",
              )}
              style={{
                ...buttonCss(p),
                borderRadius: p.buttonShape === "square" ? 6 : 999,
                boxShadow: "none",
              }}
            >
              {busy ? "Joining..." : "Subscribe"}
            </button>
          </form>
        )}
        {err && (
          <p className={cx("mt-1.5 font-medium", compact ? "text-[10px]" : "text-xs")} style={{ color: "#f87171" }}>
            {err}
          </p>
        )}
      </div>
    </div>
  );
}

// ---------- Phone mockup ----------
export function PhoneMockup({
  children,
  width = 290,
  className,
  style,
  statusLight = true,
}: {
  children: ReactNode;
  width?: number;
  className?: string;
  style?: CSSProperties;
  statusLight?: boolean;
}) {
  const height = Math.round(width * 2.06);
  const pad = Math.max(7, Math.round(width * 0.034));
  return (
    <div
      className={cx(
        !className?.includes("absolute") && "relative",
        "shrink-0 rounded-[46px] bg-[#16141f] shadow-phone",
        className,
      )}
      style={{ width, height, padding: pad, borderRadius: width * 0.16, ...style }}
    >
      <div className="absolute inset-0 rounded-[inherit] ring-1 ring-white/10 ring-inset" />
      <span className="absolute top-[22%] -left-[3px] h-12 w-[3px] rounded-l bg-[#2a2735]" />
      <span className="absolute top-[32%] -left-[3px] h-12 w-[3px] rounded-l bg-[#2a2735]" />
      <span className="absolute top-[26%] -right-[3px] h-16 w-[3px] rounded-r bg-[#2a2735]" />
      <div
        className="relative h-full w-full overflow-hidden bg-white"
        style={{ borderRadius: width * 0.16 - pad }}
      >
        <div
          className={cx(
            "pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 pt-2.5 text-[11px] font-semibold",
            statusLight ? "text-white" : "text-ink",
          )}
        >
          <span>9:41</span>
          <span className="flex items-center gap-1">
            <svg viewBox="0 0 18 12" className="h-2.5 w-3.5" fill="currentColor">
              <rect x="0" y="8" width="3" height="4" rx="1" />
              <rect x="5" y="5" width="3" height="7" rx="1" />
              <rect x="10" y="2.5" width="3" height="9.5" rx="1" />
              <rect x="15" y="0" width="3" height="12" rx="1" />
            </svg>
            <svg viewBox="0 0 26 12" className="h-2.5 w-5" fill="none" stroke="currentColor">
              <rect x=".5" y=".5" width="22" height="11" rx="3" strokeOpacity=".5" />
              <rect
                x="2.5"
                y="2.5"
                width="16"
                height="7"
                rx="1.5"
                fill="currentColor"
                stroke="none"
              />
              <rect
                x="24"
                y="4"
                width="1.5"
                height="4"
                rx=".75"
                fill="currentColor"
                stroke="none"
                opacity=".5"
              />
            </svg>
          </span>
        </div>
        <div className="absolute top-2 left-1/2 z-30 h-[22px] w-[30%] -translate-x-1/2 rounded-full bg-black" />
        <div className="no-scrollbar h-full overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export const ProfilePhone = memo(function ProfilePhone({
  profile,
  links,
  content,
  width = 290,
  className,
  style,
  showBranding = true,
  hideExtras,
  maxLinks,
  onLinkClick,
}: {
  profile: ProfileConfig;
  links: LinkItem[];
  content?: ProfileContent;
  width?: number;
  className?: string;
  style?: CSSProperties;
  showBranding?: boolean;
  hideExtras?: boolean;
  maxLinks?: number;
  onLinkClick?: (label: string) => void;
}) {
  const statusLight = profile.layout === "banner" || isLightColor(profile.textColor);
  return (
    <PhoneMockup width={width} className={className} style={style} statusLight={statusLight}>
      <ProfileView
        profile={profile}
        links={links}
        content={content}
        compact
        showBranding={showBranding}
        hideExtras={hideExtras}
        maxLinks={maxLinks}
        onLinkClick={onLinkClick}
      />
    </PhoneMockup>
  );
});

// ---------- Theme preview tile ----------
export function ThemeSwatchPreview({
  themeId,
  className,
}: {
  themeId: string;
  className?: string;
}) {
  const t = themeById(themeId);
  const p = {
    buttonStyle: t.buttonStyle,
    buttonColor: t.buttonColor,
    buttonText: t.buttonText,
    textColor: t.text,
  } as ProfileConfig;
  const rr = t.buttonShape === "pill" ? 999 : t.buttonShape === "rounded" ? 8 : 3;
  return (
    <div
      className={cx("flex flex-col items-center px-4 pt-5 pb-4", className)}
      style={{ background: t.bg, color: t.text }}
    >
      <div
        className="size-9 rounded-full"
        style={{
          background: `linear-gradient(135deg, ${t.swatch[1]}, ${t.swatch[2]})`,
          boxShadow: `0 0 0 2px ${mix(t.text, 30)}`,
        }}
      />
      <div className="mt-2 h-2 w-16 rounded-full" style={{ background: t.text, opacity: 0.9 }} />
      <div className="mt-1 h-1.5 w-10 rounded-full" style={{ background: t.text, opacity: 0.45 }} />
      <div className="mt-3 flex w-full flex-col gap-1.5">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-5 w-full"
            style={{
              ...buttonCss(p),
              borderRadius: rr,
              boxShadow: t.buttonStyle === "shadow" ? `2px 2px 0 ${t.text}` : undefined,
            }}
          />
        ))}
      </div>
      <p className="mt-2.5 text-[11px] font-bold" style={{ fontFamily: fontFamily(t.font) }}>
        Aa
      </p>
    </div>
  );
}
