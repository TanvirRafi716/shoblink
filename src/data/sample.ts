import type { LinkItem, Platform, ProfileConfig, ProfileContent } from "../types";
import { AVATARS, COVERS } from "./images";
import { themeById } from "./themes";

export function profileFromTheme(themeId: string, base: Partial<ProfileConfig>): ProfileConfig {
  const t = themeById(themeId);
  return {
    name: "Creator",
    username: "creator",
    bio: "",
    avatar: AVATARS.maya,
    cover: COVERS.gradientCool,
    bgMode: "theme",
    gradient: { from: "#7257F5", via: "#477BFF", to: "#3DD6C6", angle: 160 },
    bgImage: COVERS.pinkSky,
    solid: "#F8F7FF",
    layout: "classic",
    socials: ["instagram", "youtube", "tiktok", "x"],
    ...base,
    themeId: t.id,
    buttonStyle: t.buttonStyle,
    buttonShape: t.buttonShape,
    buttonColor: t.buttonColor,
    buttonText: t.buttonText,
    font: t.font,
    textColor: t.text,
  };
}

export const DEFAULT_PROFILE: ProfileConfig = profileFromTheme("aurora", {
  name: "Maya Rahman",
  username: "mayarahman",
  bio: "Visual designer & creator. Design breakdowns, presets and behind-the-scenes from Dhaka.",
  avatar: AVATARS.maya,
  cover: COVERS.gradientWarm,
  socials: ["instagram", "youtube", "tiktok", "dribbble", "linkedin"],
  verified: true,
});

export const DEFAULT_LINKS: LinkItem[] = [
  {
    id: "l1",
    title: "Watch: I redesigned 5 iconic logos",
    url: "youtube.com/@mayarahman",
    platform: "youtube",
    enabled: true,
    featured: true,
    thumbnail: COVERS.desk2,
    clicks: 4821,
  },
  {
    id: "l2",
    title: "Daily design inspiration",
    url: "instagram.com/maya.designs",
    platform: "instagram",
    enabled: true,
    featured: false,
    clicks: 3912,
  },
  {
    id: "l3",
    title: "View my portfolio",
    url: "mayarahman.design/work",
    platform: "portfolio",
    enabled: true,
    featured: false,
    thumbnail: COVERS.desk,
    clicks: 2764,
  },
  {
    id: "l4",
    title: "Personal website",
    url: "mayarahman.design",
    platform: "website",
    enabled: true,
    featured: false,
    clicks: 1630,
  },
  {
    id: "l5",
    title: "Open-source UI kits on GitHub",
    url: "github.com/mayarahman",
    platform: "github",
    enabled: true,
    featured: false,
    clicks: 1288,
  },
  {
    id: "l6",
    title: "Join the Creative Circle group",
    url: "facebook.com/groups/creativecircle",
    platform: "facebook",
    enabled: true,
    featured: false,
    clicks: 954,
  },
  {
    id: "l7",
    title: "Live workshop: Color for brands",
    url: "shoblink.me/mayarahman/workshop",
    platform: "link",
    enabled: false,
    featured: false,
    schedule: { start: "2025-06-14T18:00", end: "2025-06-15T20:00" },
    clicks: 0,
  },
];

export const DEFAULT_CONTENT: ProfileContent = {
  video: {
    title: "I redesigned 5 iconic logos in 24 hours",
    thumb: COVERS.desk2,
    duration: "12:48",
    views: "184K views",
  },
  products: [
    { name: "Gradient Preset Pack", price: "$24", img: COVERS.gradientWarm },
    { name: "Brand Kit Template", price: "$39", img: COVERS.gradientCool },
  ],
  gallery: [COVERS.desk, COVERS.pinkSky, COVERS.cafe],
};

export const CATEGORIES = [
  "Technology",
  "Design",
  "Photography",
  "Gaming",
  "Business",
  "Education",
  "Lifestyle",
  "Music",
] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Creator {
  handle: string;
  name: string;
  category: Category;
  avatar: string;
  cover: string;
  themeId: string;
  followers: string;
  views: string;
  bio: string;
  socials: Platform[];
  verified?: boolean;
  trending?: boolean;
}

export const CREATORS: Creator[] = [
  {
    handle: "mayarahman",
    name: "Maya Rahman",
    category: "Design",
    avatar: AVATARS.maya,
    cover: COVERS.gradientWarm,
    themeId: "aurora",
    followers: "128K",
    views: "2.4M",
    bio: "Visual designer sharing brand breakdowns & presets.",
    socials: ["instagram", "youtube", "dribbble", "linkedin"],
    verified: true,
    trending: true,
  },
  {
    handle: "leocodes",
    name: "Leo Carter",
    category: "Technology",
    avatar: AVATARS.leo,
    cover: COVERS.code,
    themeId: "midnight",
    followers: "86K",
    views: "1.1M",
    bio: "Full-stack dev. Shipping open-source tools weekly.",
    socials: ["github", "x", "youtube", "linkedin"],
    verified: true,
    trending: true,
  },
  {
    handle: "avabloom",
    name: "Ava Bloom",
    category: "Lifestyle",
    avatar: AVATARS.ava,
    cover: COVERS.cafe,
    themeId: "sunset",
    followers: "240K",
    views: "5.8M",
    bio: "Slow living, florals and Sunday cafe guides.",
    socials: ["instagram", "tiktok", "youtube", "spotify"],
    verified: true,
    trending: true,
  },
  {
    handle: "tomasreyes",
    name: "Tomás Reyes",
    category: "Lifestyle",
    avatar: `${import.meta.env.BASE_URL}home/chef.jpg`,
    cover: `${import.meta.env.BASE_URL}home/chef.jpg`,
    themeId: "sunset",
    followers: "118K",
    views: "2.1M",
    bio: "Chef in Lisbon. Weeknight recipes, supper clubs and kitchen notes.",
    socials: ["instagram", "youtube", "tiktok"],
    verified: true,
  },
  {
    handle: "kaiplays",
    name: "Kai Nakamura",
    category: "Gaming",
    avatar: AVATARS.kai,
    cover: COVERS.gaming,
    themeId: "neon",
    followers: "512K",
    views: "9.2M",
    bio: "Speedrunner, streamer, chaos enjoyer. Live nightly.",
    socials: ["twitch", "youtube", "x", "tiktok"],
    verified: true,
    trending: true,
  },
  {
    handle: "sofialens",
    name: "Sofía Marín",
    category: "Photography",
    avatar: AVATARS.sofia,
    cover: COVERS.mountains,
    themeId: "elegant",
    followers: "97K",
    views: "1.6M",
    bio: "Landscape photographer chasing golden hour.",
    socials: ["instagram", "youtube", "x"],
    verified: true,
    trending: true,
  },
  {
    handle: "danielokafor",
    name: "Daniel Okafor",
    category: "Business",
    avatar: AVATARS.daniel,
    cover: COVERS.office,
    themeId: "clean",
    followers: "64K",
    views: "820K",
    bio: "Founder coach. Weekly notes on building calm companies.",
    socials: ["linkedin", "x", "youtube"],
  },
  {
    handle: "priyalearns",
    name: "Priya Shah",
    category: "Education",
    avatar: AVATARS.priya,
    cover: COVERS.books,
    themeId: "ocean",
    followers: "153K",
    views: "3.1M",
    bio: "Making physics feel like magic. 300+ free lessons.",
    socials: ["youtube", "instagram", "tiktok"],
    verified: true,
    trending: true,
  },
  {
    handle: "marcuslee",
    name: "Marcus Lee",
    category: "Music",
    avatar: AVATARS.marcus,
    cover: COVERS.stage,
    themeId: "aurora",
    followers: "330K",
    views: "6.4M",
    bio: 'Producer & keys. New EP "Afterglow" out now.',
    socials: ["spotify", "youtube", "instagram", "tiktok"],
    verified: true,
  },
  {
    handle: "noahbuilds",
    name: "Noah Bennett",
    category: "Technology",
    avatar: AVATARS.noah,
    cover: COVERS.monitor,
    themeId: "ocean",
    followers: "45K",
    views: "540K",
    bio: "Indie hacker. Building tiny profitable apps.",
    socials: ["github", "x", "linkedin"],
  },
  {
    handle: "linahaddad",
    name: "Lina Haddad",
    category: "Design",
    avatar: AVATARS.lina,
    cover: COVERS.desk,
    themeId: "lavender",
    followers: "71K",
    views: "980K",
    bio: "Product designer. Figma tips & UI teardown threads.",
    socials: ["dribbble", "instagram", "x"],
  },
  {
    handle: "ethanshoots",
    name: "Ethan Brooks",
    category: "Photography",
    avatar: AVATARS.ethan,
    cover: COVERS.sunbeams,
    themeId: "midnight",
    followers: "38K",
    views: "410K",
    bio: "Alpine trips, film cameras and print drops.",
    socials: ["instagram", "youtube"],
  },
  {
    handle: "zarasings",
    name: "Zara Ahmed",
    category: "Music",
    avatar: AVATARS.zara,
    cover: COVERS.musicRoom,
    themeId: "neon",
    followers: "210K",
    views: "4.7M",
    bio: "Singer-songwriter. Tour dates & merch below.",
    socials: ["spotify", "instagram", "tiktok", "youtube"],
    verified: true,
  },
  {
    handle: "omarfaruk",
    name: "Omar Faruk",
    category: "Business",
    avatar: AVATARS.omar,
    cover: COVERS.office2,
    themeId: "elegant",
    followers: "52K",
    views: "690K",
    bio: "Brand strategist helping D2C brands scale in Asia.",
    socials: ["linkedin", "x", "instagram"],
  },
  {
    handle: "chloemartin",
    name: "Chloé Martin",
    category: "Lifestyle",
    avatar: AVATARS.chloe,
    cover: COVERS.patio,
    themeId: "lavender",
    followers: "89K",
    views: "1.3M",
    bio: "Paris apartment diaries, recipes and small joys.",
    socials: ["instagram", "tiktok", "youtube"],
  },
  {
    handle: "ryanplays",
    name: "Ryan Cho",
    category: "Gaming",
    avatar: AVATARS.ryan,
    cover: COVERS.gaming2,
    themeId: "neon",
    followers: "177K",
    views: "3.3M",
    bio: "Competitive FPS coach. VOD reviews every Friday.",
    socials: ["twitch", "youtube", "x"],
  },
  {
    handle: "hanakim",
    name: "Hana Kim",
    category: "Education",
    avatar: AVATARS.hana,
    cover: COVERS.books2,
    themeId: "lavender",
    followers: "62K",
    views: "760K",
    bio: "Language coach. Learn Korean with daily 5-min drills.",
    socials: ["youtube", "instagram", "tiktok"],
  },
];

const CATEGORY_LINKS: Record<Category, [string, Platform][]> = {
  Technology: [
    ["Latest open-source project", "github"],
    ["Dev tutorials on YouTube", "youtube"],
    ["Read my engineering blog", "website"],
    ["Hire me for consulting", "email"],
  ],
  Design: [
    ["Portfolio & case studies", "portfolio"],
    ["Shots on Dribbble", "dribbble"],
    ["Free Figma resources", "shop"],
    ["Design newsletter", "email"],
  ],
  Photography: [
    ["Print shop — limited editions", "shop"],
    ["Lightroom presets", "shop"],
    ["Behind the lens on YouTube", "youtube"],
    ["Book a shoot", "email"],
  ],
  Gaming: [
    ["Watch live on Twitch", "twitch"],
    ["Best clips & highlights", "youtube"],
    ["Join the Discord squad", "link"],
    ["My setup & gear", "shop"],
  ],
  Business: [
    ["Book a strategy call", "link"],
    ["Weekly founder notes", "email"],
    ["Connect on LinkedIn", "linkedin"],
    ["Read the case studies", "website"],
  ],
  Education: [
    ["Free lessons playlist", "youtube"],
    ["Download study guides", "shop"],
    ["Join the learning community", "link"],
    ["Private tutoring", "email"],
  ],
  Lifestyle: [
    ["My favorite things", "shop"],
    ["Weekly vlog", "youtube"],
    ["Recipes & guides", "website"],
    ["Daily moments", "instagram"],
  ],
  Music: [
    ['Stream "Afterglow" on Spotify', "spotify"],
    ["Official music videos", "youtube"],
    ["Tour dates & tickets", "link"],
    ["Merch store", "shop"],
  ],
};

export function creatorPage(c: Creator): {
  profile: ProfileConfig;
  links: LinkItem[];
  content: ProfileContent;
} {
  if (c.handle === "mayarahman")
    return { profile: { ...DEFAULT_PROFILE }, links: DEFAULT_LINKS, content: DEFAULT_CONTENT };
  const profile = profileFromTheme(c.themeId, {
    name: c.name,
    username: c.handle,
    bio: c.bio,
    avatar: c.avatar,
    cover: c.cover,
    socials: c.socials,
    verified: c.verified,
    layout: c.category === "Photography" || c.category === "Gaming" ? "banner" : "classic",
  });
  const links: LinkItem[] = CATEGORY_LINKS[c.category].map(([title, platform], i) => ({
    id: `${c.handle}-${i}`,
    title,
    url: `shoblink.me/${c.handle}/${i}`,
    platform,
    enabled: true,
    featured: i === 0,
    thumbnail: i === 0 ? c.cover : undefined,
    clicks: 1000 - i * 120,
  }));
  const content: ProfileContent = {
    video: {
      title: `${c.category} — my most watched video`,
      thumb: c.cover,
      duration: "9:32",
      views: `${c.views} views`,
    },
    products: [
      { name: "Signature Collection", price: "$29", img: COVERS.product1 },
      { name: "Starter Bundle", price: "$15", img: COVERS.product3 },
    ],
  };
  return { profile, links, content };
}

// Hero showcase profiles
export const SHOWCASE = {
  leo: creatorPage(CREATORS[1]),
  ava: creatorPage(CREATORS[2]),
  kai: creatorPage(CREATORS[3]),
};

// --- Analytics sample data (deterministic) ---
function wave(i: number, seed: number) {
  return (
    Math.sin(i * 0.55 + seed) * 0.5 +
    Math.sin(i * 0.21 + seed * 2) * 0.35 +
    Math.cos(i * 1.3 + seed) * 0.15
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function makeSeries(days: number) {
  const end = new Date(2025, 5, 12);
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(end);
    d.setDate(end.getDate() - (days - 1 - i));
    const trend = 1 + (i / days) * 0.6;
    const views = Math.round((1400 + wave(i, 1.2) * 520) * trend);
    const visitors = Math.round(views * (0.64 + wave(i, 2.4) * 0.05));
    const clicks = Math.round(views * (0.36 + wave(i, 3.1) * 0.06));
    return { label: `${MONTHS[d.getMonth()]} ${d.getDate()}`, views, visitors, clicks };
  });
}

export const TRAFFIC_SOURCES = [
  { name: "Instagram", value: 38, color: "#FF4FA3" },
  { name: "TikTok", value: 22, color: "#191827" },
  { name: "YouTube", value: 17, color: "#FF5B4F" },
  { name: "Direct", value: 13, color: "#7257F5" },
  { name: "X / Twitter", value: 6, color: "#477BFF" },
  { name: "Other", value: 4, color: "#C7C2E0" },
];

export const DEVICES = [
  { name: "Mobile", value: 78, color: "#7257F5" },
  { name: "Desktop", value: 17, color: "#477BFF" },
  { name: "Tablet", value: 5, color: "#FF7B73" },
];

export const COUNTRIES = [
  { code: "BD", name: "Bangladesh", value: 28400, pct: 31 },
  { code: "US", name: "United States", value: 18200, pct: 20 },
  { code: "IN", name: "India", value: 12900, pct: 14 },
  { code: "GB", name: "United Kingdom", value: 8300, pct: 9 },
  { code: "AE", name: "UAE", value: 6100, pct: 7 },
  { code: "CA", name: "Canada", value: 4800, pct: 5 },
  { code: "DE", name: "Germany", value: 3900, pct: 4 },
];

export const ACTIVITY = [
  {
    who: "Someone in London",
    what: 'clicked "Brand Kit Template"',
    time: "2m ago",
    kind: "click" as const,
  },
  { who: "New subscriber", what: "joined your email list", time: "14m ago", kind: "sub" as const },
  { who: "Sale", what: "Gradient Preset Pack — $24.00", time: "38m ago", kind: "sale" as const },
  { who: "Traffic spike", what: "+312 visits from TikTok", time: "1h ago", kind: "spike" as const },
  {
    who: "Someone in Dhaka",
    what: 'clicked "View my portfolio"',
    time: "2h ago",
    kind: "click" as const,
  },
];
