import type { SVGProps } from "react";
import { Briefcase, Globe, Link2, Mail, ShoppingBag } from "lucide-react";
import type { Platform } from "../types";

type P = SVGProps<SVGSVGElement>;
const base = (p: P) => ({
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  ...p,
});

export const InstagramIcon = (p: P) => (
  <svg {...base(p)}>
    <rect x="2" y="2" width="20" height="20" rx="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);
export const YoutubeIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
    <path d="m10 15 5-3-5-3z" />
  </svg>
);
export const FacebookIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);
export const GithubIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);
export const TiktokIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M21 7.917v4.034a9.948 9.948 0 0 1-5-1.951v4.5a6.5 6.5 0 1 1-8-6.326v4.326a2.5 2.5 0 1 0 4 2v-11.5h4.083a6.005 6.005 0 0 0 4.917 4.917z" />
  </svg>
);
export const XIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 4l11.733 16h4.267l-11.733-16z" />
    <path d="M4 20l6.768-6.768m2.46-2.46L20 4" />
  </svg>
);
export const LinkedinIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);
export const SpotifyIcon = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M8 11.973c2.5-1.473 5.5-.973 7.5.527" />
    <path d="M9 15c1.5-1 4-1 5 .5" />
    <path d="M7 9c2-1 6-2 10 .5" />
  </svg>
);
export const TwitchIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M21 2H3v16h5v4l4-4h5l4-4V2zm-10 9V7m5 4V7" />
  </svg>
);
export const DribbbleIcon = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="10" />
    <path d="M19.13 5.09C15.22 9.14 10 10.44 2.25 10.94" />
    <path d="M21.75 12.84c-6.62-1.41-12.14 1-16.38 6.32" />
    <path d="M8.56 2.75c4.37 6 6 9.42 8 17.72" />
  </svg>
);

export const PLATFORMS: Record<
  Platform,
  { label: string; color: string; Icon: (p: P) => React.ReactElement; domain: string }
> = {
  instagram: {
    label: "Instagram",
    color: "#E1306C",
    Icon: InstagramIcon,
    domain: "instagram.com/",
  },
  youtube: { label: "YouTube", color: "#FF2D2D", Icon: YoutubeIcon, domain: "youtube.com/@" },
  facebook: { label: "Facebook", color: "#1877F2", Icon: FacebookIcon, domain: "facebook.com/" },
  github: { label: "GitHub", color: "#24292F", Icon: GithubIcon, domain: "github.com/" },
  tiktok: { label: "TikTok", color: "#111111", Icon: TiktokIcon, domain: "tiktok.com/@" },
  x: { label: "X", color: "#0F1419", Icon: XIcon, domain: "x.com/" },
  linkedin: { label: "LinkedIn", color: "#0A66C2", Icon: LinkedinIcon, domain: "linkedin.com/in/" },
  spotify: { label: "Spotify", color: "#1DB954", Icon: SpotifyIcon, domain: "open.spotify.com/" },
  twitch: { label: "Twitch", color: "#9146FF", Icon: TwitchIcon, domain: "twitch.tv/" },
  dribbble: { label: "Dribbble", color: "#EA4C89", Icon: DribbbleIcon, domain: "dribbble.com/" },
  website: {
    label: "Website",
    color: "#477BFF",
    Icon: (p) => <Globe {...(p as object)} />,
    domain: "",
  },
  portfolio: {
    label: "Portfolio",
    color: "#7257F5",
    Icon: (p) => <Briefcase {...(p as object)} />,
    domain: "",
  },
  shop: {
    label: "Shop",
    color: "#FF7B73",
    Icon: (p) => <ShoppingBag {...(p as object)} />,
    domain: "",
  },
  email: {
    label: "Email",
    color: "#22C79A",
    Icon: (p) => <Mail {...(p as object)} />,
    domain: "mailto:",
  },
  link: { label: "Link", color: "#6E6C85", Icon: (p) => <Link2 {...(p as object)} />, domain: "" },
};

export function PlatformIcon({
  platform,
  className = "size-4",
  ...rest
}: { platform: Platform } & P) {
  const { Icon } = PLATFORMS[platform];
  return <Icon className={className} {...rest} />;
}

export function LogoMark({
  className = "size-8",
  tone = "brand",
}: {
  className?: string;
  tone?: "brand" | "light" | "ink";
  dot?: string;
}) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}logo.png`}
      alt="shoblink logo"
      className={`${className} rounded-lg object-contain ${tone === "light" ? "bg-white p-0.5" : ""}`}
    />
  );
}

export function Logo({
  className = "",
  light = false,
  tone,
  dot,
}: {
  className?: string;
  light?: boolean;
  tone?: "brand" | "light" | "ink";
  dot?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <LogoMark className="size-7 -mr-0.5" tone={tone ?? (light ? "light" : "brand")} dot={dot} />
      <span
        className={`text-[19px] font-semibold tracking-[-0.04em] ${light ? "text-white" : "text-ink"}`}
      >
        shoblink
      </span>
    </span>
  );
}
