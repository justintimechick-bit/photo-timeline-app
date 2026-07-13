create extension if not exists "pgcrypto";

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table public.timelines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  category text not null default 'other',   -- e.g. family | spouse | team | event | trip | other
  cover_photo_id uuid,                        -- FK added after photos exists
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index timelines_user_id_idx on public.timelines(user_id);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  timeline_id uuid not null references public.timelines(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null,
  original_filename text,
  taken_at timestamptz,                       -- from EXIF DateTimeOriginal; nullable
  taken_at_source text not null default 'unknown',  -- exif | manual | file | unknown
  local_date date not null,                   -- day used for grouping (see tz note, Section 9)
  latitude double precision,
  longitude double precision,
  place_label text,                           -- optional; reverse geocoding is deferred
  width int,
  height int,
  file_size bigint,
  mime_type text,
  created_at timestamptz not null default now()
);
create index photos_timeline_date_idx on public.photos(timeline_id, local_date);
create index photos_user_id_idx on public.photos(user_id);

alter table public.timelines
  add constraint timelines_cover_photo_fk
  foreign key (cover_photo_id) references public.photos(id) on delete set null;

create table public.day_entries (
  id uuid primary key default gen_random_uuid(),
  timeline_id uuid not null references public.timelines(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (timeline_id, entry_date)
);
create index day_entries_timeline_date_idx on public.day_entries(timeline_id, entry_date);

-- auto-create a profile row on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
