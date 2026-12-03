export type Platform =
  | "instagram"
  | "youtube"
  | "facebook"
  | "github"
  | "tiktok"
  | "x"
  | "linkedin"
  | "spotify"
  | "twitch"
  | "dribbble"
  | "website"
  | "portfolio"
  | "shop"
  | "email"
  | "link";

export type ButtonStyle = "fill" | "outline" | "soft" | "shadow" | "glass";
export type ButtonShape = "pill" | "rounded" | "square";
export type Layout = "classic" | "banner" | "split" | "grid";
export type BgMode = "theme" | "gradient" | "image" | "solid";
export type FontId = "jakarta" | "bricolage" | "space" | "fraunces" | "syne" | "instrument";

export interface Theme {
  id: string;
  name: string;
  bg: string;
  text: string;
  buttonStyle: ButtonStyle;
  buttonShape: ButtonShape;
  buttonColor: string;
  buttonText: string;
  font: FontId;
  swatch: string[];
  tag?: "Popular" | "New";
  description: string;
}

export interface Gradient {
  from: string;
  via: string;
  to: string;
  angle: number;
}

export interface FeaturedVideo {
  url: string;
  title: string;
  thumb: string;
}

export interface ProductItem {
  id?: string;
  name: string;
  price: string;
  img: string;
  url?: string;
}

export interface EmailBlockConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
}

export interface ProfileConfig {
  name: string;
  username: string;
  bio: string;
  avatar: string;
  cover: string;
  themeId: string;
  bgMode: BgMode;
  gradient: Gradient;
  bgImage: string;
  solid: string;
  buttonStyle: ButtonStyle;
  buttonShape: ButtonShape;
  buttonColor: string;
  buttonText: string;
  font: FontId;
  textColor: string;
  layout: Layout;
  socials: Platform[];
  socialLinks?: Partial<Record<Platform, string>>;
  verified?: boolean;
  featuredVideo?: FeaturedVideo | null;
  feedGallery?: string[];
  products?: ProductItem[];
  emailBlock?: EmailBlockConfig | null;
}

export interface LinkItem {
  id: string;
  title: string;
  url: string;
  platform: Platform;
  enabled: boolean;
  featured: boolean;
  thumbnail?: string;
  schedule?: { start: string; end: string } | null;
  clicks: number;
}

export interface ProfileContent {
  video?: { title: string; thumb: string; duration: string; views: string; url?: string };
  products?: ProductItem[];
  gallery?: string[];
}
