import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSessionUserId, sanitizeColor, sanitizeImageUrl, sanitizeUrl, verifyCsrfOrigin } from './_lib/auth.js';
import { getSql, mapLinkRow, mapProfileRow } from './_lib/db.js';
import { FREE_MAX_SOCIALS, FREE_THEME_ID, getUserPlan, validateServerHandle } from './_lib/plan.js';

function detectDevice(ua: string): 'Mobile' | 'Tablet' | 'Desktop' {
  const s = ua.toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(s)) return 'Tablet';
  if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/.test(s)) return 'Mobile';
  return 'Desktop';
}

function detectReferrer(ref: string): string {
  const s = ref.toLowerCase();
  if (!s) return 'Direct';
  if (s.includes('instagram')) return 'Instagram';
  if (s.includes('youtube') || s.includes('youtu.be')) return 'YouTube';
  if (s.includes('tiktok')) return 'TikTok';
  if (s.includes('twitter') || s.includes('t.co') || s.includes('x.com')) return 'X';
  if (s.includes('facebook') || s.includes('fb.')) return 'Facebook';
  if (s.includes('linkedin')) return 'LinkedIn';
  return 'Other';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const sql = getSql();

    if (req.method === 'GET') {
      const username = ((req.query.username as string) || '').trim().toLowerCase().slice(0, 30);
      if (!username) return res.status(400).json({ error: 'username is required' });

      const [profileRow] = await sql`
        SELECT * FROM profiles WHERE LOWER(username) = ${username} AND published = TRUE
      `;
      if (!profileRow) return res.status(404).json({ error: 'Profile not found' });

      const linkRows = await sql`
        SELECT * FROM links
        WHERE user_id = ${profileRow.user_id} AND enabled = TRUE
        ORDER BY sort_order ASC
      `;

      // Record a real page view (auto-create page_views table if missing)
      try {
        await sql`
          CREATE TABLE IF NOT EXISTS page_views (
            id BIGSERIAL PRIMARY KEY,
            user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            device TEXT NOT NULL DEFAULT 'Mobile',
            referrer TEXT NOT NULL DEFAULT 'Direct',
            viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;
        const ua = String(req.headers['user-agent'] || '');
        const ref = String(req.headers['referer'] || '');
        const device = detectDevice(ua);
        const source = detectReferrer(ref);
        await sql`
          INSERT INTO page_views (user_id, device, referrer)
          VALUES (${profileRow.user_id}, ${device}, ${source})
        `;
      } catch {
        // Best-effort view tracking
      }

      return res.status(200).json({
        profile: mapProfileRow(profileRow),
        showBranding: profileRow.show_branding,
        links: linkRows.map(mapLinkRow),
      });
    }

    if (req.method === 'PUT') {
      if (!verifyCsrfOrigin(req)) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }
      const userId = getSessionUserId(req);
      if (!userId) return res.status(401).json({ error: 'Unauthorized' });

      const { profile, showBranding, published } = (req.body || {}) as Record<string, any>;
      if (!profile) return res.status(400).json({ error: 'profile payload required' });

      const cleanHandle = String(profile.username || '')
        .toLowerCase()
        .replace(/[^a-z0-9_.]/g, '')
        .slice(0, 30);

      if (cleanHandle) {
        const handleErr = validateServerHandle(cleanHandle);
        if (handleErr) {
          return res.status(400).json({ error: handleErr });
        }
        const conflict = await sql`
          SELECT user_id FROM profiles WHERE LOWER(username) = ${cleanHandle} AND user_id != ${userId}
        `;
        if (conflict.length > 0) {
          return res.status(409).json({ error: 'Username is already taken' });
        }
      }

      // Ensure extra columns exist for existing databases
      await sql`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS featured_video JSONB`.catch(() => {});
      await sql`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS feed_gallery JSONB DEFAULT '[]'::jsonb`.catch(() => {});
      await sql`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS products JSONB DEFAULT '[]'::jsonb`.catch(() => {});
      await sql`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS social_links JSONB DEFAULT '{}'::jsonb`.catch(() => {});
      await sql`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email_block JSONB`.catch(() => {});
      await sql`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email_block JSONB`.catch(() => {});

      const cleanSocialLinks: Record<string, string> = {};
      if (profile.socialLinks && typeof profile.socialLinks === 'object') {
        const entries = Object.entries(profile.socialLinks as Record<string, unknown>).slice(0, 15);
        for (const [key, val] of entries) {
          const k = String(key).toLowerCase().replace(/[^a-z]/g, '').slice(0, 20);
          const raw = String(val ?? '').trim();
          if (!k || !raw) continue;
          if (k === 'email') {
            cleanSocialLinks[k] = raw.toLowerCase().startsWith('mailto:')
              ? sanitizeUrl(raw)
              : `mailto:${raw.replace(/[^a-zA-Z0-9.@_+-]/g, '').slice(0, 120)}`;
          } else {
            cleanSocialLinks[k] = sanitizeUrl(raw);
          }
        }
      }

      const rawVideo = profile.featuredVideo;
      const cleanVideo =
        rawVideo && typeof rawVideo === 'object' && rawVideo.url
          ? {
              url: sanitizeUrl(rawVideo.url),
              title: String(rawVideo.title || 'Featured video').slice(0, 120),
              thumb: sanitizeImageUrl(rawVideo.thumb),
            }
          : null;

      const cleanGallery = Array.isArray(profile.feedGallery)
        ? profile.feedGallery
            .map((g: unknown) => sanitizeImageUrl(g))
            .filter(Boolean)
            .slice(0, 9)
        : [];

      const cleanProducts = Array.isArray(profile.products)
        ? profile.products
            .slice(0, 20)
            .map((pr: any, idx: number) => ({
              id: String(pr?.id || `prd_${idx}`).slice(0, 60),
              name: String(pr?.name || 'Product').slice(0, 80),
              price: String(pr?.price || '$0').slice(0, 24),
              img: sanitizeImageUrl(pr?.img),
              url: pr?.url ? sanitizeUrl(pr.url) : '',
            }))
        : [];

      const rawGrad = profile.gradient || {};
      const safeGradient = {
        from: sanitizeColor(rawGrad.from, '#312e81'),
        via: sanitizeColor(rawGrad.via, '#7257F5'),
        to: sanitizeColor(rawGrad.to, '#14b8a6'),
        angle: Math.max(0, Math.min(360, Number(rawGrad.angle) || 135)),
      };

      const rawEmailBlock = profile.emailBlock;
      const cleanEmailBlock =
        rawEmailBlock && typeof rawEmailBlock === 'object' && rawEmailBlock.enabled
          ? {
              enabled: true,
              title: String(rawEmailBlock.title || 'Join my newsletter').slice(0, 80),
              subtitle: String(rawEmailBlock.subtitle || 'Get updates right in your inbox.').slice(0, 140),
            }
          : null;

      // Server-side Free vs Pro enforcement (clamps Pro-only fields if user is on Free plan)
      const planInfo = await getUserPlan(sql, userId);
      const isPro = planInfo?.plan === 'pro';

      const enforcedThemeId = isPro ? String(profile.themeId ?? FREE_THEME_ID).slice(0, 30) : FREE_THEME_ID;
      const enforcedBgMode = isPro ? String(profile.bgMode ?? 'theme').slice(0, 20) : 'theme';
      const enforcedLayout = isPro ? String(profile.layout ?? 'classic').slice(0, 20) : 'classic';
      const enforcedVerified = isPro ? Boolean(profile.verified) : false;
      const enforcedShowBranding = isPro ? Boolean(showBranding ?? true) : true;
      const enforcedVideo = isPro ? cleanVideo : null;
      const enforcedGallery = isPro ? cleanGallery : [];
      const enforcedProducts = isPro ? cleanProducts : [];
      const enforcedEmailBlock = isPro ? cleanEmailBlock : null;
      const enforcedSocials = Array.isArray(profile.socials)
        ? profile.socials.slice(0, isPro ? 15 : FREE_MAX_SOCIALS)
        : [];

      const [updated] = await sql`
        UPDATE profiles
        SET
          username = COALESCE(${cleanHandle || null}, username),
          name = ${String(profile.name ?? 'Creator').slice(0, 80)},
          bio = ${String(profile.bio ?? '').slice(0, 300)},
          avatar = ${sanitizeImageUrl(profile.avatar)},
          cover = ${sanitizeImageUrl(profile.cover)},
          theme_id = ${enforcedThemeId},
          bg_mode = ${enforcedBgMode},
          gradient = ${JSON.stringify(safeGradient)}::jsonb,
          bg_image = ${sanitizeImageUrl(profile.bgImage)},
          solid = ${sanitizeColor(profile.solid, '#191827')},
          button_style = ${String(profile.buttonStyle ?? 'fill').slice(0, 20)},
          button_shape = ${String(profile.buttonShape ?? 'pill').slice(0, 20)},
          button_color = ${sanitizeColor(profile.buttonColor, '#191827')},
          button_text = ${sanitizeColor(profile.buttonText, '#FFFFFF')},
          font = ${String(profile.font ?? 'jakarta').slice(0, 20)},
          text_color = ${sanitizeColor(profile.textColor, '#191827')},
          layout = ${enforcedLayout},
          socials = ${JSON.stringify(enforcedSocials)}::jsonb,
          social_links = ${JSON.stringify(cleanSocialLinks)}::jsonb,
          verified = ${enforcedVerified},
          featured_video = ${enforcedVideo ? JSON.stringify(enforcedVideo) : null}::jsonb,
          feed_gallery = ${JSON.stringify(enforcedGallery)}::jsonb,
          products = ${JSON.stringify(enforcedProducts)}::jsonb,
          email_block = ${enforcedEmailBlock ? JSON.stringify(enforcedEmailBlock) : null}::jsonb,
          show_branding = ${enforcedShowBranding},
          published = ${Boolean(published ?? true)},
          updated_at = NOW()
        WHERE user_id = ${userId}
        RETURNING *
      `;

      return res.status(200).json({
        profile: mapProfileRow(updated),
        showBranding: updated.show_branding,
        published: updated.published,
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err: any) {
    console.error('[api/profile]', err);
    return res.status(500).json({ error: 'Profile service error' });
  }
}
