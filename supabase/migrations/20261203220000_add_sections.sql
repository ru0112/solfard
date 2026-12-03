create table public.sections (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 80),
  start_seconds numeric not null
    check (start_seconds >= 0 and start_seconds < 'Infinity'::numeric),
  sheet_page integer not null check (sheet_page >= 1),
  created_at timestamptz not null default now()
);

create index sections_room_start_seconds_idx
  on public.sections (room_id, start_seconds, created_at);

alter table public.sections enable row level security;

grant select, insert on public.sections to anon, authenticated;

create policy "Anyone can read room sections"
  on public.sections for select to anon, authenticated
  using (true);

create policy "Anyone can add room sections"
  on public.sections for insert to anon, authenticated
  with check (true);
