import { createClient } from '@supabase/supabase-js';
export const BUCKET = 'mzansi-video-vault';
export const LIMIT = 4 * 1024 * 1024;
export function store() {
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {auth: {persistSession: false, autoRefreshToken: false}});
}
export async function prune(db) {
  const {data, error} = await db.from('mzansi_video_vault').select('id,object_path').lte('expires_at', new Date().toISOString()).limit(100);
  if (error) throw error;
  if (!data.length) return 0;
  const removed = await db.storage.from(BUCKET).remove(data.map(x => x.object_path));
  if (removed.error) throw removed.error;
  const deleted = await db.from('mzansi_video_vault').delete().in('id', data.map(x => x.id));
  if (deleted.error) throw deleted.error;
  return data.length;
}
