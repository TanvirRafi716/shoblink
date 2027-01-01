import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { checkRateLimit, getSessionUserId, verifyCsrfOrigin } from './_lib/auth.js';

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB decoded
const DATA_URL_RE = /^data:image\/(webp|jpeg|jpg|png|gif);base64,([a-zA-Z0-9+/=]+)$/;

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac('sha256', key).update(data).digest();
}

function getR2Config() {
  const accountId = (process.env.R2_ACCOUNT_ID || '').trim();
  const accessKeyId = (process.env.R2_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || '').trim();
  const bucket = (process.env.R2_BUCKET_NAME || '').trim();
  const publicUrl = (process.env.R2_PUBLIC_URL || '').trim().replace(/\/+$/, '');

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicUrl) {
    return null;
  }
  return { accountId, accessKeyId, secretAccessKey, bucket, publicUrl };
}

async function putObjectToR2(
  cfg: NonNullable<ReturnType<typeof getR2Config>>,
  key: string,
  body: Buffer,
  contentType: string,
): Promise<void> {
  const host = `${cfg.accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = `/${cfg.bucket}/${key}`;
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const region = 'auto';
  const service = 's3';

  const payloadHash = sha256Hex(body);
  const cacheControl = 'public, max-age=31536000, immutable';

  const canonicalHeaders =
    `cache-control:${cacheControl}\n` +
    `content-type:${contentType}\n` +
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;
  const signedHeaders = 'cache-control;content-type;host;x-amz-content-sha256;x-amz-date';

  const canonicalRequest = [
    'PUT',
    canonicalUri,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmacSha256(`AWS4${cfg.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await fetch(`https://${host}${canonicalUri}`, {
    method: 'PUT',
    headers: {
      'Cache-Control': cacheControl,
      'Content-Type': contentType,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
      Authorization: authorization,
    },
    body: new Uint8Array(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`R2 upload failed (${res.status}): ${errText.slice(0, 200)}`);
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    res.setHeader('Cache-Control', 'no-store');

    if (!verifyCsrfOrigin(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked' });
    }

    const userId = getSessionUserId(req);
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    if (!checkRateLimit(`upload:${userId}`, 40, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many uploads. Please wait a few minutes.' });
    }

    const cfg = getR2Config();
    if (!cfg) {
      // Graceful fallback: frontend keeps compressed data URL until R2 env vars are added
      return res.status(200).json({ configured: false });
    }

    const rawDataUrl = String((req.body as { dataUrl?: string } | undefined)?.dataUrl || '').trim();
    const match = DATA_URL_RE.exec(rawDataUrl);
    if (!match) {
      return res.status(400).json({ error: 'Invalid image payload' });
    }

    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const mime = `image/${match[1] === 'jpg' ? 'jpeg' : match[1]}`;
    const buffer = Buffer.from(match[2], 'base64');

    if (buffer.byteLength === 0 || buffer.byteLength > MAX_UPLOAD_BYTES) {
      return res.status(413).json({ error: 'Image is too large (max 2 MB)' });
    }

    const key = `u/${userId}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
    await putObjectToR2(cfg, key, buffer, mime);

    return res.status(200).json({
      configured: true,
      url: `${cfg.publicUrl}/${key}`,
    });
  } catch (err: any) {
    console.error('[api/upload]', err);
    return res.status(500).json({ error: 'Image upload failed' });
  }
}
