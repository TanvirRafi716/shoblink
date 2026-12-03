import { neon } from '@neondatabase/serverless';

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL environment variable is not configured');
  }
  return neon(url);
}

export function mapProfileRow(row: Record<string, any>) {
  return {
    name: row.name,
    username: row.username,
    bio: row.bio,
    avatar: row.avatar,
    cover: row.cover,
    themeId: row.theme_id,
    bgMode: row.bg_mode,
    gradient: row.gradient,
    bgImage: row.bg_image,
    solid: row.solid,
    buttonStyle: row.button_style,
    buttonShape: row.button_shape,
    buttonColor: row.button_color,
    buttonText: row.button_text,
    font: row.font,
    textColor: row.text_color,
    layout: row.layout,
    socials: row.socials,
    socialLinks: row.social_links && typeof row.social_links === 'object' ? row.social_links : {},
    verified: row.verified,
    featuredVideo: row.featured_video ?? null,
    feedGallery: Array.isArray(row.feed_gallery) ? row.feed_gallery : [],
    products: Array.isArray(row.products) ? row.products : [],
    emailBlock: row.email_block && typeof row.email_block === 'object' ? row.email_block : null,
  };
}

export function mapLinkRow(row: Record<string, any>) {
  return {
    id: row.id,
    title: row.title,
    url: row.url,
    platform: row.platform,
    enabled: row.enabled,
    featured: row.featured,
    thumbnail: row.thumbnail ?? undefined,
    schedule: row.schedule ?? null,
    clicks: row.clicks,
  };
}
