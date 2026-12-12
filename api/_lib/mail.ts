import crypto from 'node:crypto';
import nodemailer from 'nodemailer';

function getSecret(): string {
  return process.env.AUTH_SECRET || 'dev-local-only-secret-key-12345678';
}

export function hashEmailCode(purpose: 'reset' | 'signup', key: string, code: string): string {
  return crypto
    .createHmac('sha256', getSecret())
    .update(`${purpose}:${key}:${code.trim()}`)
    .digest('hex');
}

export function verifyEmailCodeHash(
  purpose: 'reset' | 'signup',
  key: string,
  code: string,
  storedHash: string,
): boolean {
  const expected = hashEmailCode(purpose, key, code);
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function hashResetCode(userId: string, code: string): string {
  return hashEmailCode('reset', userId, code);
}

export function verifyResetCodeHash(userId: string, code: string, storedHash: string): boolean {
  return verifyEmailCodeHash('reset', userId, code, storedHash);
}

function createMailer() {
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');

  if (!smtpUser || !smtpPass) {
    throw new Error('Email service is not configured on the server yet');
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  return { transporter, smtpUser };
}

function buildCodeEmailHtml(title: string, subtitle: string, code: string, footer: string): string {
  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;background:#f4f7fb;border-radius:16px;">
      <div style="background:#ffffff;border-radius:16px;padding:28px;border:1px solid #e4eaf2;">
        <h2 style="margin:0 0 8px;color:#0a1424;font-size:20px;">${title}</h2>
        <p style="margin:0 0 20px;color:#5b677b;font-size:14px;line-height:1.5;">
          ${subtitle} This code expires in <strong>15 minutes</strong>.
        </p>
        <div style="background:#0a1424;color:#2dd4bf;font-family:monospace;font-size:32px;font-weight:700;letter-spacing:8px;text-align:center;padding:16px 20px;border-radius:12px;">
          ${code}
        </div>
        <p style="margin:20px 0 0;color:#8d99ae;font-size:12px;line-height:1.5;">
          ${footer}
        </p>
      </div>
    </div>
  `;
}

export async function sendResetCodeEmail(toEmail: string, code: string): Promise<void> {
  const { transporter, smtpUser } = createMailer();
  await transporter.sendMail({
    from: `"Shob Link" <${smtpUser}>`,
    to: toEmail,
    subject: `${code} is your Shob Link password reset code`,
    text: `Your Shob Link password reset code is: ${code}\n\nThis code expires in 15 minutes. If you didn't request this, you can safely ignore this email.`,
    html: buildCodeEmailHtml(
      'Reset your Shob Link password',
      'Enter the 6-digit code below on Shob Link to set a new password.',
      code,
      'If you did not request a password reset, you can safely ignore this email.',
    ),
  });
}

export async function sendSignupCodeEmail(toEmail: string, code: string): Promise<void> {
  const { transporter, smtpUser } = createMailer();
  await transporter.sendMail({
    from: `"Shob Link" <${smtpUser}>`,
    to: toEmail,
    subject: `${code} is your Shob Link verification code`,
    text: `Your Shob Link verification code is: ${code}\n\nEnter this 6-digit code to finish creating your Shob Link account. It expires in 15 minutes.`,
    html: buildCodeEmailHtml(
      'Verify your Shob Link email',
      'Enter the 6-digit code below to verify your email and launch your Shob Link page.',
      code,
      'If you did not try to create a Shob Link account, you can safely ignore this email.',
    ),
  });
}
