alter table public.profiles    enable row level security;
alter table public.timelines   enable row level security;
alter table public.photos      enable row level security;
alter table public.day_entries enable row level security;

-- profiles
create policy "profiles select own" on public.profiles for select using (auth.uid() = id);
create policy "profiles insert own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles update own" on public.profiles for update using (auth.uid() = id);

-- owner CRUD pattern for the three content tables
create policy "timelines select own"   on public.timelines   for select using (auth.uid() = user_id);
create policy "timelines insert own"   on public.timelines   for insert with check (auth.uid() = user_id);
create policy "timelines update own"   on public.timelines   for update using (auth.uid() = user_id);
create policy "timelines delete own"   on public.timelines   for delete using (auth.uid() = user_id);

create policy "photos select own"      on public.photos      for select using (auth.uid() = user_id);
create policy "photos insert own"      on public.photos      for insert with check (auth.uid() = user_id);
create policy "photos update own"      on public.photos      for update using (auth.uid() = user_id);
create policy "photos delete own"      on public.photos      for delete using (auth.uid() = user_id);

create policy "day_entries select own" on public.day_entries for select using (auth.uid() = user_id);
create policy "day_entries insert own" on public.day_entries for insert with check (auth.uid() = user_id);
create policy "day_entries update own" on public.day_entries for update using (auth.uid() = user_id);
create policy "day_entries delete own" on public.day_entries for delete using (auth.uid() = user_id);
