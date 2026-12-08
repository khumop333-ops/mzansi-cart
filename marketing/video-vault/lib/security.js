import { createHmac, timingSafeEqual } from 'node:crypto';

export function configured() {
  return Boolean(process.env.VAULT_ACCESS_KEY && process.env.VAULT_ACCESS_KEY.length >= 32 && process.env.VAULT_SESSION_SECRET && process.env.VAULT_SESSION_SECRET.length >= 32 && process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}
export function equal(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const aa = Buffer.from(a), bb = Buffer.from(b);
  return aa.length === bb.length && timingSafeEqual(aa, bb);
}
export function token(expiry) {
  const payload = String(expiry);
  const signature = createHmac('sha256', process.env.VAULT_SESSION_SECRET).update(payload).digest('hex');
  return `${payload}.${signature}`;
}
export function verify(value, now = Date.now()) {
  if (!configured() || typeof value !== 'string') return false;
  const parts = value.split('.');
  if (parts.length !== 2 || !/^\d{13}$/.test(parts[0])) return false;
  const expires = Number(parts[0]);
  return expires > now && expires <= now + 8 * 60 * 60 * 1000 && equal(value, token(expires));
}
export function sameOrigin(req) {
  const origin = req.headers.get('origin');
  // The platform's proxy supplies the external host in these headers.
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  try { return Boolean(origin && host && new URL(origin).host === host && ['http:', 'https:'].includes(new URL(origin).protocol)); } catch { return false; }
}
