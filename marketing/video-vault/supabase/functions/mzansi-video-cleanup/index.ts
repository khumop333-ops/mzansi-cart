// Invoked by pg_cron through pg_net. Secrets stay in Supabase Vault and Edge env.
// verify_jwt is disabled because this endpoint authenticates a private Vault token.
Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const candidate = req.headers.get('x-vault-cleanup-token');
  if (!candidate || candidate.length !== 64) return new Response('Unauthorized', { status: 401 });
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) return new Response('Not configured', { status: 503 });
  const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
  try {
    const check = await fetch(`${url}/rest/v1/rpc/mzansi_video_vault_check_cleanup_token`, {
      method: 'POST', headers, body: JSON.stringify({ candidate }),
    });
    if (!check.ok || await check.json() !== true) return new Response('Unauthorized', { status: 401 });
    const cutoff = encodeURIComponent(new Date().toISOString());
    const query = await fetch(`${url}/rest/v1/mzansi_video_vault?select=id,object_path&expires_at=lte.${cutoff}&limit=100`, { headers });
    if (!query.ok) throw new Error('Listing expired files failed');
    const rows = await query.json();
    if (!Array.isArray(rows)) throw new Error('Unexpected response');
    if (rows.length === 0) return Response.json({ deleted: 0 });
    const removal = await fetch(`${url}/storage/v1/object/mzansi-video-vault`, {
      method: 'DELETE', headers, body: JSON.stringify({ prefixes: rows.map((row: {object_path: string}) => row.object_path) }),
    });
    if (!removal.ok) throw new Error('Storage deletion failed');
    // Rows are removed only after the Storage API confirms deletion.
    const ids = rows.map((row: {id: string}) => row.id).filter((id: string) => /^[0-9a-f-]{36}$/i.test(id));
    if (ids.length !== rows.length) throw new Error('Invalid row ID');
    const deletion = await fetch(`${url}/rest/v1/mzansi_video_vault?id=in.(${ids.join(',')})`, { method: 'DELETE', headers });
    if (!deletion.ok) throw new Error('Metadata deletion failed');
    return Response.json({ deleted: rows.length });
  } catch (err) {
    console.error('Video vault cleanup failed', err instanceof Error ? err.message : 'unknown error');
    return new Response('Cleanup failed', { status: 500 });
  }
});
