import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  Check,
  Globe2,
  Link2,
  Mail,
  MousePointerClick,
  Palette,
  Pause,
  Play,
  Plus,
  Share2,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Video,
  Music2,
} from "lucide-react";
import { goToSection, navigate, useApp } from "../../store";
import { cleanHandleInput, validateHandle } from "../../lib/handles";
import { Logo, PlatformIcon } from "../../components/icons";
import { cx } from "../../components/ui";
import { CREATORS } from "../../data/sample";
import { fontFamily } from "../../data/themes";
import type { ButtonShape, ButtonStyle, FontId, Gradient, Platform } from "../../types";
import "./home.css";

const photo = (name: string) => `${import.meta.env.BASE_URL}home/${name}.jpg`;

const scrollTo = (id: string) =>
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

const depth = (d: number) => ({ "--d": d }) as CSSProperties;

function SectionIntro({
  eyebrow,
  title,
  text,
  action,
  light,
  center,
}: {
  eyebrow: string;
  title: ReactNode;
  text?: ReactNode;
  action?: ReactNode;
  light?: boolean;
  center?: boolean;
}) {
  return (
    <div className={cx("h-intro", light && "h-intro-light", center && "h-intro-center")}>
      <div>
        <p className="h-eyebrow">
          <span className="h-dot" />
          {eyebrow}
        </p>
        <h2>{title}</h2>
      </div>
      {(text || action) && (
        <div className="h-intro-side">
          {text && <p>{text}</p>}
          {action}
        </div>
      )}
    </div>
  );
}

export function ClaimForm({ id, onColor }: { id: string; onColor?: boolean }) {
  const { user, updateProfile, toast } = useApp();
  const [name, setName] = useState("");
  return (
    <form
      className={cx("h-claim", onColor && "h-claim-on-color")}
      onSubmit={(e) => {
        e.preventDefault();
        const handle = cleanHandleInput(name);
        if (handle) {
          const err = validateHandle(handle);
          if (err) {
            toast(err);
            return;
          }
        }
        if (user) {
          if (handle) updateProfile({ username: handle });
          navigate("/dashboard/appearance");
        } else {
          navigate(handle ? `/signup?handle=${encodeURIComponent(handle)}` : "/signup");
        }
      }}
    >
      <label htmlFor={id} className="h-claim-field">
        <span>shoblink.me/</span>
        <input
          id={id}
          value={name}
          maxLength={30}
          placeholder="yourname"
          autoComplete="off"
          onChange={(e) => setName(e.target.value.replace(/[^a-zA-Z0-9_.-]/g, ""))}
        />
      </label>
      <button type="submit">
        Claim your link <ArrowRight size={17} />
      </button>
    </form>
  );
}

export function Aurora({ variant = "light" }: { variant?: "light" | "dark" | "cta" }) {
  return (
    <div className={cx("h-aurora", `h-aurora-${variant}`)} aria-hidden>
      <i className="h-blob h-blob-1" />
      <i className="h-blob h-blob-2" />
      <i className="h-blob h-blob-3" />
      <i className="h-blob h-blob-4" />
      <span className="h-grain" />
    </div>
  );
}

// ---------- Hero ----------
function PhonePage() {
  const [following, setFollowing] = useState(false);
  return (
    <div className="h-phone" aria-label="Example Shob Link page for Ava Bloom">
      <div className="h-phone-screen">
        <div className="h-phone-status">
          <span>9:41</span>
          <i className="h-phone-notch" />
          <span className="h-phone-signal">
            <b />
            <b />
            <b />
          </span>
        </div>
        <div className="h-phone-profile">
          <img src={photo("portrait")} alt="Ava Bloom" fetchPriority="high" />
          <h3>
            Ava Bloom <BadgeCheck size={16} />
          </h3>
          <p>Travel stories, slow mornings and the places in between.</p>
          <div className="h-phone-socials">
            {(["instagram", "youtube", "tiktok", "spotify"] as Platform[]).map((p) => (
              <PlatformIcon key={p} platform={p} className="size-[15px]" />
            ))}
          </div>
          <button
            className={cx("h-phone-follow", following && "is-on")}
            aria-pressed={following}
            onClick={() => setFollowing((v) => !v)}
          >
            {following ? (
              <>
                <Check size={14} /> Following
              </>
            ) : (
              "Follow"
            )}
          </button>
        </div>
        <div className="h-phone-links">
          {(
            [
              ["youtube", "Latest travel film"],
              ["website", "Free Lisbon guide"],
              ["instagram", "Daily stories"],
            ] as [Platform, string][]
          ).map(([p, t]) => (
            <button key={t} onClick={() => navigate("/avabloom")}>
              <PlatformIcon platform={p} className="size-4" />
              <span>{t}</span>
              <ArrowUpRight size={14} />
            </button>
          ))}
        </div>
        <button
          className="h-phone-video"
          onClick={() => navigate("/avabloom")}
          aria-label="Watch 72 hours on the Atlantic coast"
        >
          <img src={photo("surf")} alt="" />
          <span className="h-play">
            <Play size={15} fill="currentColor" />
          </span>
          <span className="h-phone-video-copy">
            <small>New video</small>
            <strong>72 hours on the Atlantic</strong>
          </span>
        </button>
      </div>
    </div>
  );
}

function HeroStage() {
  const { toast } = useApp();
  const ref = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [added, setAdded] = useState(false);
  const [joined, setJoined] = useState(false);
  const [email, setEmail] = useState("");

  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    el.style.setProperty("--my", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  const reset = () => {
    ref.current?.style.setProperty("--mx", "0");
    ref.current?.style.setProperty("--my", "0");
  };

  const bars = [34, 52, 44, 68, 58, 82, 100];

  return (
    <div className="h-stage" ref={ref} onPointerMove={move} onPointerLeave={reset}>
      <div className="h-stage-glow" aria-hidden />

      <div className="h-float h-float-photo-a" style={depth(-1)} aria-hidden>
        <img src={photo("coast")} alt="" />
      </div>
      <div className="h-float h-float-photo-b" style={depth(-1)} aria-hidden>
        <img src={photo("mountain")} alt="" />
      </div>

      <div className="h-float h-float-phone" style={depth(0.6)}>
        <PhonePage />
      </div>

      <div className="h-float h-float-live" style={depth(2.4)}>
        <div className="h-glass h-live-chip">
          <i /> 128 people on Ava’s page
        </div>
      </div>

      <div className="h-float h-float-music" style={depth(2)}>
        <article className={cx("h-glass h-card h-music", playing && "is-playing")}>
          <img src={photo("studio")} alt="" />
          <div>
            <span className="h-card-label">
              <PlatformIcon platform="spotify" className="size-3.5" /> Now playing
            </span>
            <strong>After Hours</strong>
            <small>Marcus Lee · 3:42</small>
            <span className="h-eq" aria-hidden>
              <b />
              <b />
              <b />
              <b />
              <b />
            </span>
          </div>
          <button
            aria-label={playing ? "Pause After Hours" : "Play After Hours"}
            aria-pressed={playing}
            onClick={() => setPlaying((v) => !v)}
          >
            {playing ? (
              <Pause size={16} fill="currentColor" />
            ) : (
              <Play size={16} fill="currentColor" />
            )}
          </button>
        </article>
      </div>

      <div className="h-float h-float-stats" style={depth(1.4)}>
        <button className="h-glass h-card h-mini-stats" onClick={() => scrollTo("analytics")}>
          <span className="h-card-label">
            <TrendingUp size={14} /> Views this week
          </span>
          <span className="h-mini-stats-row">
            <strong>12,480</strong>
            <em>+32%</em>
          </span>
          <span className="h-mini-bars" aria-hidden>
            {bars.map((b, i) => (
              <i key={i} style={{ height: `${b}%` }} />
            ))}
          </span>
        </button>
      </div>

      <div className="h-float h-float-shop" style={depth(1.8)}>
        <article className="h-glass h-card h-shop">
          <img src={photo("product")} alt="Matte-black studio podcast microphone" />
          <div>
            <span>
              <strong>Studio USB Mic</strong>
              <small>$89 · Ships worldwide</small>
            </span>
            <button
              aria-label="Add Studio USB Mic to cart"
              aria-pressed={added}
              className={cx(added && "is-on")}
              onClick={() => {
                setAdded((v) => !v);
                if (!added) toast("Studio USB Mic added");
              }}
            >
              {added ? <Check size={16} /> : <Plus size={16} />}
            </button>
          </div>
        </article>
      </div>

      <div className="h-float h-float-news" style={depth(2.6)}>
        <form
          className="h-glass h-card h-news"
          onSubmit={(e) => {
            e.preventDefault();
            setJoined(true);
          }}
        >
          <span className="h-card-label">
            <Mail size={14} /> The Sunday letter
          </span>
          {joined ? (
            <p className="h-news-done" role="status">
              <Check size={15} /> You’re on the list.
            </p>
          ) : (
            <div className="h-news-row">
              <input
                type="email"
                required
                aria-label="Email for Ava's newsletter"
                placeholder="you@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button type="submit" aria-label="Join Ava's newsletter">
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

const PLATFORMS: [Platform, string][] = [
  ["instagram", "Instagram"],
  ["tiktok", "TikTok"],
  ["youtube", "YouTube"],
  ["spotify", "Spotify"],
  ["github", "GitHub"],
  ["linkedin", "LinkedIn"],
  ["x", "X"],
  ["email", "Email"],
];

function Hero() {
  return (
    <section className="h-hero">
      <Aurora />
      <div className="h-wrap h-hero-copy">
        <h1>
          Everything <span className="h-nowrap">you make.</span>
          <br />
          <span className="h-grad-text">One link.</span>
        </h1>
        <p className="h-lede">
          Videos, music, products and socials on one fast, beautiful page — share it everywhere you
          show up.
        </p>
        <ClaimForm id="hero-username" />
        <ul className="h-hero-meta">
          {["Free to start", "Live in two minutes", "No code needed"].map((t) => (
            <li key={t}>
              <Check size={15} /> {t}
            </li>
          ))}
        </ul>
      </div>
      <HeroStage />
      <div className="h-platforms">
        <span>Works with the platforms you already use</span>
        <div className="h-marquee">
          <ul>
            {[...PLATFORMS, ...PLATFORMS].map(([p, label], i) => (
              <li key={`${p}-${i}`} aria-hidden={i >= PLATFORMS.length}>
                <PlatformIcon platform={p} className="size-[18px]" />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

// ---------- Blocks ----------
type BlockId = "links" | "video" | "music" | "shop" | "email";
const BLOCKS: { id: BlockId; label: string; text: string; tint: string; icon: typeof Link2 }[] = [
  {
    id: "links",
    label: "Links",
    text: "Buttons with icons, thumbnails and scheduling.",
    tint: "radial-gradient(70% 80% at 10% 10%, #A8F0E4 0%, transparent 60%), radial-gradient(70% 80% at 95% 90%, #BFDDFF 0%, transparent 60%), #EAF6F7",
    icon: Link2,
  },
  {
    id: "video",
    label: "Video",
    text: "Play YouTube and TikTok right on your page.",
    tint: "radial-gradient(70% 80% at 10% 10%, #FFD2B8 0%, transparent 60%), radial-gradient(70% 80% at 95% 90%, #FFE9A8 0%, transparent 60%), #FFF5EC",
    icon: Video,
  },
  {
    id: "music",
    label: "Music",
    text: "Spotify and SoundCloud players that actually play.",
    tint: "radial-gradient(70% 80% at 10% 10%, #BDF3D2 0%, transparent 60%), radial-gradient(70% 80% at 95% 90%, #E3F9A8 0%, transparent 60%), #F0FAF3",
    icon: Music2,
  },
  {
    id: "shop",
    label: "Shop",
    text: "Sell products and downloads with one-tap checkout.",
    tint: "radial-gradient(70% 80% at 10% 10%, #FFE3A3 0%, transparent 60%), radial-gradient(70% 80% at 95% 90%, #FFCDB8 0%, transparent 60%), #FFF8EB",
    icon: ShoppingBag,
  },
  {
    id: "email",
    label: "Email sign-up",
    text: "Grow a list you own — not one an algorithm owns.",
    tint: "radial-gradient(70% 80% at 10% 10%, #C2E2FF 0%, transparent 60%), radial-gradient(70% 80% at 95% 90%, #B4F0FA 0%, transparent 60%), #EEF6FF",
    icon: Mail,
  },
];

function BlockPreview({ id }: { id: BlockId }) {
  const { toast } = useApp();
  const [track, setTrack] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  if (id === "links")
    return (
      <div className="h-block-links">
        <div className="h-mini-head">
          <img src={photo("ava")} alt="" />
          <span>
            <strong>Ava Bloom</strong>
            <small>@avabloom</small>
          </span>
        </div>
        {(
          [
            ["instagram", "Daily stories"],
            ["youtube", "Latest travel film"],
            ["website", "Lisbon guide (free PDF)"],
            ["email", "Work with me"],
          ] as [Platform, string][]
        ).map(([p, t]) => (
          <button key={t} onClick={() => navigate("/avabloom")}>
            <PlatformIcon platform={p} className="size-[18px]" />
            <span>{t}</span>
            <ArrowUpRight size={16} />
          </button>
        ))}
      </div>
    );
  if (id === "video")
    return (
      <div className="h-block-video">
        <button
          className="h-block-thumb"
          onClick={() => navigate("/avabloom")}
          aria-label="Play 72 hours on the Atlantic coast"
        >
          <img src={photo("surf")} alt="A surfer riding a wave" />
          <span className="h-play">
            <Play size={22} fill="currentColor" />
          </span>
          <span className="h-duration">12:48</span>
        </button>
        <strong>72 hours on the Atlantic coast</strong>
        <small>
          <PlatformIcon platform="youtube" className="size-4" /> Ava Bloom · 184K views
        </small>
      </div>
    );
  if (id === "music")
    return (
      <div className="h-block-music">
        <div className="h-album">
          <img src={photo("guitar")} alt="A guitarist on stage under a spotlight" />
          <span>
            <small>EP · 2025</small>
            <strong>Afterglow</strong>
            <small>Marcus Lee</small>
          </span>
        </div>
        {["After Hours", "Slow Burn", "Northern Line"].map((t, i) => (
          <button
            key={t}
            className={cx(track === i && "is-active")}
            aria-pressed={track === i}
            onClick={() => setTrack(track === i ? null : i)}
          >
            <span className="h-track-icon">
              {track === i ? (
                <Pause size={13} fill="currentColor" />
              ) : (
                <Play size={13} fill="currentColor" />
              )}
            </span>
            <span>{t}</span>
            <small>{["3:42", "4:05", "3:18"][i]}</small>
          </button>
        ))}
      </div>
    );
  if (id === "shop")
    return (
      <div className="h-block-shop">
        {[
          { img: photo("product"), name: "Studio USB Mic", price: "$89" },
          { img: photo("ceramics"), name: "Studio mug", price: "$42" },
        ].map((p) => (
          <article key={p.name}>
            <img src={p.img} alt={p.name} />
            <strong>{p.name}</strong>
            <div>
              <span>{p.price}</span>
              <button onClick={() => toast(`${p.name} selected`)}>Buy</button>
            </div>
          </article>
        ))}
      </div>
    );
  return (
    <form
      className="h-block-email"
      onSubmit={(e) => {
        e.preventDefault();
        setDone(true);
      }}
    >
      <span className="h-email-icon">
        <Mail size={22} />
      </span>
      <strong>The Sunday letter</strong>
      <p>One email a week: new places, new films, and what I’m loving lately.</p>
      {done ? (
        <p className="h-news-done" role="status">
          <Check size={16} /> You’re subscribed!
        </p>
      ) : (
        <>
          <input
            type="email"
            required
            aria-label="Email for the Sunday letter"
            placeholder="you@email.com"
          />
          <button type="submit">Subscribe</button>
        </>
      )}
    </form>
  );
}

function Blocks() {
  const [active, setActive] = useState<BlockId>("links");
  const current = BLOCKS.find((b) => b.id === active)!;
  return (
    <section id="features" className="h-section h-blocks">
      <div className="h-wrap">
        <SectionIntro
          eyebrow="Blocks"
          title={
            <>
              Not just <span className="h-grad-text">links.</span>
            </>
          }
          text="Mix links with videos, music, products and sign-ups. Every block looks good on its own — and better together."
        />
        <div className="h-blocks-grid">
          <div className="h-glass h-block-tabs" role="tablist" aria-label="Block types">
            {BLOCKS.map((b) => (
              <button
                key={b.id}
                role="tab"
                aria-selected={active === b.id}
                className={cx(active === b.id && "is-active")}
                onClick={() => setActive(b.id)}
              >
                <span className="h-block-icon">
                  <b.icon size={19} />
                </span>
                <span>
                  <strong>{b.label}</strong>
                  <small>{b.text}</small>
                </span>
              </button>
            ))}
          </div>
          <div className="h-block-stage" style={{ background: current.tint }} role="tabpanel">
            <span className="h-glass h-stage-label">{current.label} block</span>
            <div key={active} className="h-glass h-block-card">
              <BlockPreview id={active} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------- Design ----------
type Look = {
  id: string;
  name: string;
  swatch: string;
  mode: "gradient" | "solid";
  gradient?: Gradient;
  solid?: string;
  text: string;
  style: ButtonStyle;
  btn: string;
  btnText: string;
  themeId: string;
};
const LOOKS: Look[] = [
  {
    id: "lagoon",
    name: "Lagoon",
    swatch: "linear-gradient(160deg, #9BF0E1, #6CC7F7 55%, #3A86FF)",
    mode: "gradient",
    gradient: { from: "#9BF0E1", via: "#6CC7F7", to: "#3A86FF", angle: 160 },
    text: "#062238",
    style: "glass",
    btn: "#FFFFFF",
    btnText: "#062238",
    themeId: "ocean",
  },
  {
    id: "sunrise",
    name: "Sunrise",
    swatch: "linear-gradient(160deg, #FFE08A, #FFA56B 55%, #FF6E4A)",
    mode: "gradient",
    gradient: { from: "#FFE08A", via: "#FFA56B", to: "#FF6E4A", angle: 160 },
    text: "#2A1206",
    style: "glass",
    btn: "#FFFFFF",
    btnText: "#2A1206",
    themeId: "sunset",
  },
  {
    id: "deep",
    name: "Deep sea",
    swatch: "linear-gradient(170deg, #0B3FBF, #1F7BFF 55%, #6FD6FF)",
    mode: "gradient",
    gradient: { from: "#0A2E8C", via: "#1F6BFF", to: "#5FD0FF", angle: 170 },
    text: "#FFFFFF",
    style: "glass",
    btn: "#FFFFFF",
    btnText: "#0A2E8C",
    themeId: "ocean",
  },
  {
    id: "matcha",
    name: "Matcha",
    swatch: "linear-gradient(160deg, #EAFBB4, #B5EFC9 55%, #7ED9CF)",
    mode: "gradient",
    gradient: { from: "#EAFBB4", via: "#B5EFC9", to: "#7ED9CF", angle: 160 },
    text: "#0F2A1F",
    style: "fill",
    btn: "#0F2A1F",
    btnText: "#EAFBB4",
    themeId: "clean",
  },
  {
    id: "ink",
    name: "Ink",
    swatch: "#0B1220",
    mode: "solid",
    solid: "#0B1220",
    text: "#F1F5F9",
    style: "fill",
    btn: "#F1F5F9",
    btnText: "#0B1220",
    themeId: "elegant",
  },
  {
    id: "paper",
    name: "Paper",
    swatch: "#F4F3EF",
    mode: "solid",
    solid: "#F4F3EF",
    text: "#14130F",
    style: "fill",
    btn: "#14130F",
    btnText: "#F4F3EF",
    themeId: "clean",
  },
];
const TYPE: { id: FontId; label: string }[] = [
  { id: "space", label: "Modern" },
  { id: "fraunces", label: "Editorial" },
  { id: "jakarta", label: "Classic" },
];
const SHAPES: { id: ButtonShape; label: string; radius: number }[] = [
  { id: "square", label: "Square", radius: 6 },
  { id: "rounded", label: "Rounded", radius: 14 },
  { id: "pill", label: "Pill", radius: 999 },
];

function lookBg(l: Look) {
  if (l.mode === "solid" || !l.gradient) return l.solid!;
  const g = l.gradient;
  return `linear-gradient(${g.angle}deg, ${g.from} 0%, ${g.via} 50%, ${g.to} 100%)`;
}
function lookButton(l: Look, radius: number): CSSProperties {
  if (l.style === "glass") {
    const lightText = l.text.toUpperCase() === "#FFFFFF";
    return {
      borderRadius: radius,
      color: l.text,
      background: lightText ? "rgba(255,255,255,.16)" : "rgba(255,255,255,.55)",
      border: lightText ? "1px solid rgba(255,255,255,.32)" : "1px solid rgba(255,255,255,.85)",
      backdropFilter: "blur(14px)",
      WebkitBackdropFilter: "blur(14px)",
    };
  }
  return { borderRadius: radius, background: l.btn, color: l.btnText };
}

function Design() {
  const { applyTheme, updateProfile, toast } = useApp();
  const [look, setLook] = useState(LOOKS[0]);
  const [font, setFont] = useState<FontId>("space");
  const [shape, setShape] = useState<ButtonShape>("pill");
  const radius = SHAPES.find((s) => s.id === shape)!.radius;
  const page: CSSProperties = {
    background: lookBg(look),
    color: look.text,
    fontFamily: fontFamily(font),
  };
  const btn = lookButton(look, radius);

  return (
    <section id="templates" className="h-section h-design">
      <Aurora variant="dark" />
      <div className="h-wrap h-design-grid">
        <div>
          <SectionIntro
            light
            eyebrow="Design"
            title={
              <>
                Make it look
                <br />
                like <span className="h-grad-text">you.</span>
              </>
            }
          />
          <p className="h-design-text">
            Pick a look, change the type, shape the buttons. Your page updates as you go.
          </p>
          <div className="h-glass-dark h-controls">
            <div className="h-control">
              <span>Look</span>
              <div className="h-looks">
                {LOOKS.map((l) => (
                  <button
                    key={l.id}
                    aria-pressed={look.id === l.id}
                    className={cx(look.id === l.id && "is-active")}
                    onClick={() => setLook(l)}
                  >
                    <i style={{ background: l.swatch }} />
                    {l.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-control">
              <span>Type</span>
              <div className="h-segment">
                {TYPE.map((t) => (
                  <button
                    key={t.id}
                    aria-pressed={font === t.id}
                    className={cx(font === t.id && "is-active")}
                    onClick={() => setFont(t.id)}
                    style={{ fontFamily: fontFamily(t.id) }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-control">
              <span>Buttons</span>
              <div className="h-segment">
                {SHAPES.map((s) => (
                  <button
                    key={s.id}
                    aria-pressed={shape === s.id}
                    className={cx(shape === s.id && "is-active")}
                    onClick={() => setShape(s.id)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <button
            className="h-btn h-btn-light"
            onClick={() => {
              applyTheme(look.themeId);
              updateProfile({
                bgMode: look.mode,
                ...(look.gradient ? { gradient: look.gradient } : { solid: look.solid }),
                textColor: look.text,
                buttonStyle: look.style,
                buttonColor: look.btn,
                buttonText: look.btnText,
                font,
                buttonShape: shape,
              });
              toast(`${look.name} look applied to your page`);
              navigate("/dashboard/appearance");
            }}
          >
            Use this look <ArrowRight size={17} />
          </button>
        </div>
        <div className="h-design-stage">
          <div className="h-design-phone">
            <div
              className="h-live-page"
              style={page}
              aria-label={`Live preview: ${look.name} look`}
            >
              <img src={photo("filmmaker")} alt="Sofía holding her camera" />
              <h3>Sofía Marín</h3>
              <p>Photographer. Chasing light in small towns.</p>
              <div className="h-live-socials">
                {(["instagram", "youtube", "email"] as Platform[]).map((p) => (
                  <PlatformIcon key={p} platform={p} className="size-[17px]" />
                ))}
              </div>
              {[
                "Print shop — limited editions",
                "Book a portrait session",
                "Lightroom presets",
              ].map((t) => (
                <span key={t} className="h-live-btn" style={btn}>
                  {t}
                </span>
              ))}
              <div className="h-live-photo" style={{ borderRadius: Math.min(radius, 20) }}>
                <img src={photo("mountain")} alt="Mountain ridges at golden hour" />
              </div>
            </div>
          </div>
          <div className="h-glass h-design-tag">
            <Palette size={15} /> {look.name} · {TYPE.find((t) => t.id === font)!.label}
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------- Creators ----------
const SHOWCASE = [
  { handle: "avabloom", tag: "Lifestyle", role: "Travel & lifestyle", cover: photo("ava") },
  { handle: "tomasreyes", tag: "Food", role: "Chef & recipe writer", cover: photo("chef") },
  { handle: "marcuslee", tag: "Music", role: "Producer & guitarist", cover: photo("guitar") },
  {
    handle: "sofialens",
    tag: "Photography",
    role: "Landscape photographer",
    cover: photo("filmmaker"),
  },
];

function Creators() {
  const [tag, setTag] = useState("All");
  const shown = SHOWCASE.filter((s) => tag === "All" || s.tag === tag);
  return (
    <section id="examples" className="h-section h-creators">
      <div className="h-wrap">
        <SectionIntro
          eyebrow="Examples"
          title="Made with Shob Link."
          text="Chefs, musicians, photographers — every page is as different as the person behind it."
          action={
            <button className="h-link" onClick={() => navigate("/signup")}>
              Claim your page <ArrowUpRight size={17} />
            </button>
          }
        />
        <div className="h-glass h-filters" role="group" aria-label="Filter examples">
          {["All", "Lifestyle", "Food", "Music", "Photography"].map((t) => (
            <button
              key={t}
              aria-pressed={tag === t}
              className={cx(tag === t && "is-active")}
              onClick={() => setTag(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="h-creator-grid">
          {shown.map((s) => {
            const c = CREATORS.find((x) => x.handle === s.handle)!;
            return (
              <button
                key={s.handle}
                className="h-creator"
                onClick={() => navigate(`/${s.handle}`)}
              >
                <img src={s.cover} alt={`${c.name}, ${s.role}`} loading="lazy" />
                <span className="h-glass h-chip">{s.tag}</span>
                <span className="h-glass h-creator-meta">
                  <span>
                    <strong>{c.name}</strong>
                    <small>{s.role}</small>
                  </span>
                  <span className="h-creator-go">
                    <ArrowUpRight size={17} />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ---------- Analytics ----------
function Insights() {
  const [range, setRange] = useState<"7d" | "30d">("7d");
  const [day, setDay] = useState(6);
  const week = [620, 840, 760, 1120, 980, 1390, 1610];
  const month = [3900, 4600, 4200, 5900, 5400, 7100, 8300];
  const values = range === "7d" ? week : month;
  const labels =
    range === "7d"
      ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
      : ["May 14", "May 19", "May 24", "May 29", "Jun 3", "Jun 8", "Jun 12"];
  const max = Math.max(...values);
  const x = (i: number) => 24 + i * 67;
  const y = (v: number) => 170 - (v / max) * 140;
  const line = values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const total = values.reduce((a, b) => a + b, 0);

  return (
    <section id="analytics" className="h-section h-insights">
      <Aurora />
      <div className="h-wrap h-insights-grid">
        <div>
          <SectionIntro eyebrow="Analytics" title="See what’s working." />
          <p className="h-insights-text">
            Know which links get clicked, where your visitors come from and what to post next.
          </p>
          <ul className="h-feature-list">
            {[
              [MousePointerClick, "Clicks and CTR for every link"],
              [Globe2, "Traffic sources and top countries"],
              [BarChart3, "Daily, weekly and monthly trends"],
            ].map(([Icon, t]) => {
              const I = Icon as typeof Globe2;
              return (
                <li key={t as string}>
                  <span>
                    <I size={18} />
                  </span>
                  {t as string}
                </li>
              );
            })}
          </ul>
          <button className="h-btn" onClick={() => navigate("/dashboard/analytics")}>
            Open analytics <ArrowRight size={17} />
          </button>
        </div>
        <div className="h-glass h-stats-card">
          <div className="h-stats-top">
            <strong>Page performance</strong>
            <div className="h-range" role="group" aria-label="Date range">
              {(["7d", "30d"] as const).map((r) => (
                <button
                  key={r}
                  aria-pressed={range === r}
                  className={cx(range === r && "is-active")}
                  onClick={() => {
                    setRange(r);
                    setDay(6);
                  }}
                >
                  {r === "7d" ? "7 days" : "30 days"}
                </button>
              ))}
            </div>
          </div>
          <div className="h-kpis">
            <div>
              <small>Views</small>
              <strong>{total.toLocaleString()}</strong>
            </div>
            <div>
              <small>Clicks</small>
              <strong>{Math.round(total * 0.36).toLocaleString()}</strong>
            </div>
            <div>
              <small>CTR</small>
              <strong>36.0%</strong>
            </div>
          </div>
          <div className="h-chart">
            <div className="h-chart-tip" style={{ left: `${(x(day) / 450) * 100}%` }}>
              <small>{labels[day]}</small>
              <strong>{values[day].toLocaleString()} views</strong>
            </div>
            <svg viewBox="0 0 450 190" role="img" aria-label="Sample page views trending upward">
              <defs>
                <linearGradient id="h-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2DD4BF" stopOpacity=".38" />
                  <stop offset="100%" stopColor="#2F7BFF" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="h-stroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#14B8A6" />
                  <stop offset="100%" stopColor="#2F7BFF" />
                </linearGradient>
              </defs>
              {[30, 100, 170].map((g) => (
                <line key={g} x1="0" x2="450" y1={g} y2={g} stroke="rgba(10,20,36,.07)" />
              ))}
              <polygon points={`${x(0)},178 ${line} ${x(6)},178`} fill="url(#h-area)" />
              <polyline
                points={line}
                fill="none"
                stroke="url(#h-stroke)"
                strokeWidth="3"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <line
                x1={x(day)}
                x2={x(day)}
                y1={y(values[day])}
                y2="178"
                stroke="#2F7BFF"
                strokeOpacity=".5"
                strokeDasharray="3 4"
              />
              <circle
                cx={x(day)}
                cy={y(values[day])}
                r="6.5"
                fill="#2F7BFF"
                stroke="#fff"
                strokeWidth="3"
              />
            </svg>
            <div className="h-chart-days">
              {labels.map((l, i) => (
                <button
                  key={l}
                  aria-label={`Show sample views for ${l}`}
                  aria-pressed={day === i}
                  onClick={() => setDay(i)}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="h-top-links">
            <small>Top links</small>
            {[
              ["youtube", "Latest travel film", 82],
              ["instagram", "Daily stories", 64],
              ["website", "Lisbon guide", 41],
            ].map(([p, t, w]) => (
              <div key={t as string}>
                <PlatformIcon platform={p as Platform} className="size-4" />
                <span>{t as string}</span>
                <i>
                  <b style={{ width: `${w}%` }} />
                </i>
                <em>{w}%</em>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------- Steps ----------
function Steps() {
  const steps: [typeof Link2, string, string][] = [
    [Sparkles, "Claim your name", "Pick shoblink.me/yourname. It’s free, and it’s yours."],
    [Plus, "Add your blocks", "Drop in links, videos, music and products. Drag to reorder."],
    [Share2, "Share everywhere", "Add it to your bio, print the QR code — you’re live."],
  ];
  return (
    <section className="h-section h-steps">
      <div className="h-wrap">
        <SectionIntro center eyebrow="How it works" title="Live in three steps." />
        <ol className="h-steps-grid">
          {steps.map(([Icon, t, d], i) => (
            <li key={t} className="h-glass">
              <span className="h-step-top">
                <span className="h-step-icon">
                  <Icon size={20} />
                </span>
                <span className="h-step-num">0{i + 1}</span>
              </span>
              <h3>{t}</h3>
              <p>{d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function HomeFooter() {
  const { toast } = useApp();
  const cols: [string, [string, () => void][]][] = [
    [
      "Product",
      [
        ["Features", () => goToSection("features")],
        ["Design", () => goToSection("templates")],
        ["Analytics", () => goToSection("analytics")],
      ],
    ],
    [
      "Company",
      [
        ["About", () => navigate("/about")],
        ["Privacy", () => navigate("/privacy")],
        [
          "Contact",
          () =>
            window.open(
              "https://mail.google.com/mail/?view=cm&fs=1&to=tanvirrafi990@gmail.com&su=Shob%20Link%20Inquiry",
              "_blank",
              "noopener,noreferrer",
            ),
        ],
      ],
    ],
  ];
  return (
    <footer className="h-footer">
      <div className="h-wrap">
        <div className="h-footer-top">
          <div>
            <Logo light tone="light" dot="#14B8A6" />
            <p>The link in bio for people who make things.</p>
          </div>
          <div className="h-footer-cols">
            {cols.map(([title, items]) => (
              <div key={title}>
                <strong>{title}</strong>
                {items.map(([label, fn]) => (
                  <button key={label} onClick={fn}>
                    {label}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="h-footer-word" aria-hidden>
          shoblink
        </div>
        <div className="h-footer-bottom">
          <span>© 2025 Shob Link</span>
          <span className="h-footer-social">
            {(["instagram", "tiktok", "x", "youtube"] as Platform[]).map((p) => (
              <button
                key={p}
                aria-label={`Shob Link on ${p}`}
                onClick={() => toast("Follow us @shoblink")}
              >
                <PlatformIcon platform={p} className="size-[18px]" />
              </button>
            ))}
          </span>
        </div>
      </div>
    </footer>
  );
}

export default function Home() {
  // Recolor shared components (nav, pricing, modals, toasts) while the homepage is open.
  useEffect(() => {
    document.body.classList.add("shob-home-active");
    return () => document.body.classList.remove("shob-home-active");
  }, []);

  return (
    <div className="shob-home">
      <Hero />
      <Blocks />
      <Design />
      <Creators />
      <Insights />
      <Steps />
      <section className="h-final">
        <div className="h-wrap">
          <div className="h-final-card">
            <Aurora variant="cta" />
            <div className="h-final-copy">
              <h2>Claim your link before someone else does.</h2>
              <p>Start free. Unlock Pro anytime with a coupon.</p>
            </div>
            <ClaimForm id="final-username" onColor />
          </div>
        </div>
      </section>
      <HomeFooter />
    </div>
  );
}
