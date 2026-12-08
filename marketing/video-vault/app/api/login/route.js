import { NextResponse } from 'next/server';
import { configured, equal, sameOrigin, token } from '../../../lib/security';
export const runtime = 'nodejs';
export async function POST(req) {
  if (!sameOrigin(req)) return new Response('Forbidden', {status: 403});
  if (!configured()) return new Response('Vault is not configured', {status: 503});
  let body; try { body = await req.json(); } catch { return new Response('Invalid request', {status: 400}); }
  if (!equal(body.key, process.env.VAULT_ACCESS_KEY)) return new Response('Access key not recognised', {status: 401, headers:{'Cache-Control':'no-store'}});
  const res = NextResponse.json({ok:true}, {headers:{'Cache-Control':'no-store'}});
  res.cookies.set('vault_session', token(Date.now() + 8*60*60*1000 - 1000), {httpOnly:true, secure:process.env.NODE_ENV === 'production', sameSite:'strict', path:'/', maxAge:8*60*60});
  return res;
}
