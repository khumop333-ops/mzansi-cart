import { cookies } from 'next/headers';
import { verify } from '../../../../lib/security';
import { store, BUCKET } from '../../../../lib/store';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(req, {params}) {
  const headers = {'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff'};
  if (!verify((await cookies()).get('vault_session')?.value)) return new Response('Unauthorized',{status:401,headers});
  const {id} = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return new Response('Not found',{status:404,headers});
  const {data,error} = await store().from('mzansi_video_vault').select('object_path,title,expires_at').eq('id',id).gt('expires_at',new Date().toISOString()).maybeSingle();
  if (error) return new Response('Unable to retrieve video',{status:500,headers});
  if (!data || Date.parse(data.expires_at) <= Date.now()) return new Response('Video expired or not found',{status:404,headers});
  const url = `${process.env.SUPABASE_URL.replace(/\/$/,'')}/storage/v1/object/${BUCKET}/${encodeURIComponent(data.object_path)}`;
  const sourceHeaders = {apikey:process.env.SUPABASE_SERVICE_ROLE_KEY, Authorization:`Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`};
  if (req.headers.get('range')) sourceHeaders.Range = req.headers.get('range');
  const result = await fetch(url,{headers:sourceHeaders,cache:'no-store'});
  if (!result.ok) return new Response('Unable to retrieve video',{status:502,headers});
  headers['Content-Type'] = 'video/mp4';
  headers['Accept-Ranges'] = 'bytes';
  for (const h of ['content-length','content-range']) if (result.headers.has(h)) headers[h] = result.headers.get(h);
  if (new URL(req.url).searchParams.has('download')) headers['Content-Disposition'] = `attachment; filename="${id}.mp4"`;
  return new Response(result.body,{status:result.status,headers});
}
