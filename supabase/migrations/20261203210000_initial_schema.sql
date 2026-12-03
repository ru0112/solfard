create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique,
  created_at timestamptz not null default now()
);

create table public.sheet_musics (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null unique references public.rooms (id) on delete cascade,
  file_path text not null,
  title text not null,
  created_at timestamptz not null default now()
);

create table public.audio_files (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null unique references public.rooms (id) on delete cascade,
  file_path text not null,
  title text not null,
  created_at timestamptz not null default now()
);

alter table public.rooms enable row level security;
alter table public.sheet_musics enable row level security;
alter table public.audio_files enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert on public.rooms to anon, authenticated;
grant select, insert, update on public.sheet_musics, public.audio_files to anon, authenticated;

create policy "Anyone can read rooms"
  on public.rooms for select to anon, authenticated
  using (true);

create policy "Anyone can create rooms"
  on public.rooms for insert to anon, authenticated
  with check (true);

create policy "Anyone can read sheet metadata"
  on public.sheet_musics for select to anon, authenticated
  using (true);

create policy "Anyone can add sheet metadata"
  on public.sheet_musics for insert to anon, authenticated
  with check (true);

create policy "Anyone can replace sheet metadata"
  on public.sheet_musics for update to anon, authenticated
  using (true) with check (true);

create policy "Anyone can read audio metadata"
  on public.audio_files for select to anon, authenticated
  using (true);

create policy "Anyone can add audio metadata"
  on public.audio_files for insert to anon, authenticated
  with check (true);

create policy "Anyone can replace audio metadata"
  on public.audio_files for update to anon, authenticated
  using (true) with check (true);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'sheets',
    'sheets',
    true,
    52428800,
    array['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif']
  ),
  (
    'audios',
    'audios',
    true,
    104857600,
    array['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/wave', 'audio/vnd.wave']
  )
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Anyone can read sheet objects"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'sheets');

create policy "Anyone can upload sheet objects"
  on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'sheets');

create policy "Anyone can replace sheet objects"
  on storage.objects for update to anon, authenticated
  using (bucket_id = 'sheets') with check (bucket_id = 'sheets');

create policy "Anyone can delete sheet objects"
  on storage.objects for delete to anon, authenticated
  using (bucket_id = 'sheets');

create policy "Anyone can read audio objects"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'audios');

create policy "Anyone can upload audio objects"
  on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'audios');

create policy "Anyone can replace audio objects"
  on storage.objects for update to anon, authenticated
  using (bucket_id = 'audios') with check (bucket_id = 'audios');

create policy "Anyone can delete audio objects"
  on storage.objects for delete to anon, authenticated
  using (bucket_id = 'audios');
