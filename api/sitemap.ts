import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSql } from './_lib/db.js';

function escapeXml(str: string) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  const baseUrl = 'https://shoblink.me';
  let userEntries = '';

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT username, updated_at
      FROM profiles
      WHERE published = TRUE AND username IS NOT NULL AND username != ''
      ORDER BY updated_at DESC
      LIMIT 5000
    `;

    userEntries = rows
      .map((r: any) => {
        const handle = encodeURIComponent(String(r.username));
        const lastmod = r.updated_at
          ? new Date(r.updated_at).toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10);
        return `  <url>\n    <loc>${escapeXml(`${baseUrl}/${handle}`)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`;
      })
      .join('\n');
  } catch {
    // Fallback to root sitemap if DB unavailable
  }

  const today = new Date().toISOString().slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${baseUrl}/about</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>${baseUrl}/privacy</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>
${userEntries}
</urlset>`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return res.status(200).send(xml);
}
