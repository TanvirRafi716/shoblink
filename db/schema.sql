-- Run this in your Neon SQL Editor to create the Shob Link database tables.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'free',
  plan_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL DEFAULT 'New Creator',
  bio TEXT NOT NULL DEFAULT '',
  avatar TEXT NOT NULL DEFAULT '',
  cover TEXT NOT NULL DEFAULT '',
  theme_id TEXT NOT NULL DEFAULT 'aurora',
  bg_mode TEXT NOT NULL DEFAULT 'theme',
  gradient JSONB NOT NULL DEFAULT '{"from":"#312e81","via":"#7257F5","to":"#14b8a6","angle":135}',
  bg_image TEXT NOT NULL DEFAULT '',
  solid TEXT NOT NULL DEFAULT '#191827',
  button_style TEXT NOT NULL DEFAULT 'fill',
  button_shape TEXT NOT NULL DEFAULT 'pill',
  button_color TEXT NOT NULL DEFAULT '#191827',
  button_text TEXT NOT NULL DEFAULT '#FFFFFF',
  font TEXT NOT NULL DEFAULT 'jakarta',
  text_color TEXT NOT NULL DEFAULT '#191827',
  layout TEXT NOT NULL DEFAULT 'classic',
  socials JSONB NOT NULL DEFAULT '["instagram","youtube","tiktok"]',
  social_links JSONB NOT NULL DEFAULT '{}',
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  featured_video JSONB,
  feed_gallery JSONB NOT NULL DEFAULT '[]',
  products JSONB NOT NULL DEFAULT '[]',
  email_block JSONB,
  show_branding BOOLEAN NOT NULL DEFAULT TRUE,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles (LOWER(username));

CREATE TABLE IF NOT EXISTS links (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'link',
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  thumbnail TEXT,
  schedule JSONB,
  clicks INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_links_user_order ON links (user_id, sort_order);

-- Bounded recent-activity log (pruned per user to latest 25 clicks for recentActivity timestamps)
CREATE TABLE IF NOT EXISTS click_events (
  id BIGSERIAL PRIMARY KEY,
  link_id TEXT NOT NULL REFERENCES links(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  clicked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_clicks_user_time ON click_events (user_id, clicked_at DESC);

-- Daily aggregated page-view counters (replaces per-view page_views event rows)
CREATE TABLE IF NOT EXISTS daily_views (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day DATE NOT NULL,
  device TEXT NOT NULL DEFAULT 'Mobile',
  referrer TEXT NOT NULL DEFAULT 'Direct',
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day, device, referrer)
);

CREATE INDEX IF NOT EXISTS idx_daily_views_user_day ON daily_views (user_id, day DESC);

-- Daily aggregated link-click counters (replaces per-click scans on click_events)
CREATE TABLE IF NOT EXISTS daily_clicks (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  link_id TEXT NOT NULL REFERENCES links(id) ON DELETE CASCADE,
  day DATE NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, link_id, day)
);

CREATE INDEX IF NOT EXISTS idx_daily_clicks_user_day ON daily_clicks (user_id, day DESC);

CREATE TABLE IF NOT EXISTS coupons (
  code TEXT PRIMARY KEY,
  duration_days INTEGER,
  max_uses INTEGER NOT NULL DEFAULT 1,
  used_count INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS coupon_redemptions (
  id BIGSERIAL PRIMARY KEY,
  code TEXT NOT NULL REFERENCES coupons(code) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (code, user_id)
);

CREATE TABLE IF NOT EXISTS password_resets (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS email_verifications (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subscribers (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  subscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, email)
);
