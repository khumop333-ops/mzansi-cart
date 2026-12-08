import { NextResponse } from 'next/server';
import { sameOrigin } from '../../../lib/security';
export async function POST(req) {
  if (!sameOrigin(req)) return new Response('Forbidden', {status:403});
  const res = NextResponse.json({ok:true}, {headers:{'Cache-Control':'no-store'}});
  res.cookies.set('vault_session', '', {httpOnly:true, secure:process.env.NODE_ENV === 'production', sameSite:'strict', path:'/', maxAge:0});
  return res;
}
