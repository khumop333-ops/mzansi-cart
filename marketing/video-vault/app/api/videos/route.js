import { cookies } from 'next/headers';
import { randomUUID } from 'node:crypto';
import { verify, sameOrigin } from '../../../lib/security';
import { store, BUCKET, LIMIT } from '../../../lib/store';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = {'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff'};
async function authorised() { return verify((await cookies()).get('vault_session')?.value); }
export async function GET() {
  if (!(await authorised())) return new Response('Unauthorized', {status:401, headers});
  const {data,error} = await store().from('mzansi_video_vault').select('id,title,expires_at,size_bytes').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false});
  if (error) return new Response('Unable to load videos', {status:500,headers});
  return Response.json(data,{headers});
}
export async function POST(req) {
  if (!sameOrigin(req)) return new Response('Forbidden', {status:403,headers});
  if (!(await authorised())) return new Response('Unauthorized', {status:401,headers});
  if (Number(req.headers.get('content-length')) > LIMIT + 65536) return new Response('File is too large', {status:413,headers});
  let form; try { form = await req.formData(); } catch { return new Response('Invalid upload', {status:400,headers}); }
  const video = form.get('video');
  if (!(video instanceof File) || video.size < 1 || video.size > LIMIT || !video.name.toLowerCase().endsWith('.mp4')) return new Response('Choose an MP4 up to 4 MB', {status:400,headers});
  const bytes = new Uint8Array(await video.arrayBuffer());
  if (bytes.length < 12 || String.fromCharCode(...bytes.slice(4, 8)) !== 'ftyp') return new Response('Invalid MP4 file', {status:400,headers});
  const title = String(form.get('title') || video.name.replace(/\.mp4$/i,'')).trim().slice(0,100);
  if (!title) return new Response('Enter a title', {status:400,headers});
  const id = randomUUID(), path = `${id}.mp4`, db = store();
  // Record first so a process interruption cannot leave an untracked object.
  const saved = await db.from('mzansi_video_vault').insert({id,title,object_path:path,size_bytes:video.size});
  if (saved.error) return new Response('Could not save video details', {status:500,headers});
  const uploaded = await db.storage.from(BUCKET).upload(path, bytes, {contentType:'video/mp4', upsert:false});
  if (uploaded.error) { const removed = await db.storage.from(BUCKET).remove([path]); if (!removed.error) await db.from('mzansi_video_vault').delete().eq('id',id); return new Response('Upload failed', {status:500,headers}); }
  return Response.json({ok:true},{status:201,headers});
}
