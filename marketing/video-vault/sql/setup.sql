-- Run once in the chosen Supabase project. Never make this bucket public.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mzansi-video-vault', 'mzansi-video-vault', false, 4194304, array['video/mp4'])
on conflict (id) do nothing;
create table if not exists public.mzansi_video_vault (
 id uuid primary key,
 title text not null,
 object_path text not null unique,
 size_bytes integer not null check (size_bytes > 0 and size_bytes <= 4194304),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now() + interval '24 hours')
);
create index if not exists mzansi_video_vault_expiry on public.mzansi_video_vault(expires_at);
alter table public.mzansi_video_vault enable row level security;
-- No public/client policies: only the service role may access this metadata.
