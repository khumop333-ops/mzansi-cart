# Mzansi Cart Video Vault

A **separate** Next.js application for private MP4s, not a route in the shopping app. Each video becomes inaccessible 24 hours after its metadata is created. Storage is private; the server checks the timestamp on each request and streams the object. Downloads stop being available immediately on expiry, even if cleanup has not run. Already downloaded copies and downloads started before expiry cannot be revoked.

## Status

The private `mzansi-video-vault` bucket and `public.mzansi_video_vault` table were provisioned in the selected `khumop333-ops's Project` Supabase project, with RLS enabled and no client policies. **The application is not live until configuration and deployment below are completed.** No videos are uploaded automatically; `renders/` is ignored by Git. Never place videos in the public folder or commit credentials.

## Deploy as its own Vercel project

1. Push this branch, then create a **separate** Vercel project from this repository with root directory `marketing/video-vault`, framework Next.js. Do not change the existing Mzansi Cart Vercel project. Set the following as server-only environment variables for the appropriate deployment environment(s):
   - `SUPABASE_URL`: your selected project's URL.
   - `SUPABASE_SERVICE_ROLE_KEY`: its secret/service role key; grants broad project access and must **never** be exposed to a browser or committed. A scoped secret key from Supabase may be preferable where supported.
   - `VAULT_ACCESS_KEY`: a random secret of at least 32 characters, used to unlock the vault. Generate a unique high-entropy value using `openssl rand -hex 32`; save it in a password manager. It is a shared key, not individual user accounts.
   - `VAULT_SESSION_SECRET`: a **different**, independently generated `openssl rand -hex 32` value for signing the 8-hour session cookie.
2. Deploy and open the separate site's URL. Enter the access key. Upload each MP4 (maximum **4 MiB**; Vercel's serverless request limit also applies). The three existing renders are in the gitignored `marketing/video/*/renders/` folders in the original workspace; download them first, then upload them using the page. If that workspace is gone, re-render from the source projects.
3. The selected Supabase project already has `mzansi-video-vault-cleanup` scheduled every five minutes. It invokes the `mzansi-video-cleanup` Edge Function using a token stored only in Supabase Vault. Each run deletes up to 100 expired objects through the Storage API, then their metadata. Check Supabase cron/Edge logs and monitor failures. Without a working schedule expired files are inaccessible but **remain stored**. Deletion is asynchronous and can be delayed by scheduling or failures; it is not guaranteed at exactly 24 hours.

4. Verify upload, playback, download, expired access, and deletion in the real deployment before relying on it. Changing the session secret signs out all sessions. Rotate the access key if exposed.

The SQL used for initial setup is `sql/setup.sql`. If provisioning another project, check that the bucket name does not already exist or have incompatible permissions before running it. Keep bucket private and do not add client access policies. Run cleanup through the Supabase Storage API, not by deleting storage metadata directly.

## Local development

```sh
cd marketing/video-vault
npm ci
cp .env.example .env.local # configure privately, never commit it
npm run dev
npm test
npm run build
```

This vault deliberately fails closed if configuration is missing. The access key must be randomly generated (there is no distributed brute-force rate limiting in this application). Keep its URL and key private. Limit traffic and add hosting-provider rate limiting if deploying publicly. This app does not render videos: it stores existing MP4 files only.
