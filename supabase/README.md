# Supabase setup (Phase 1)

These SQL files define the database schema, Row Level Security policies, and Storage
bucket + policies for Photo Timeline. **You run them yourself** in the Supabase
dashboard — the app never runs migrations. This is a deliberate review gate.

## Run order

Open your project → **SQL Editor** → **New query**, then paste and **Run** each file
**in this exact order** (dependencies flow top to bottom):

1. **`schema.sql`** — extensions, tables (`profiles`, `timelines`, `photos`,
   `day_entries`), indexes, the `timelines.cover_photo_id` FK (added after `photos`
   exists), and the `handle_new_user` trigger that auto-creates a `profiles` row on signup.
2. **`policies.sql`** — enables RLS on all four tables and adds the owner-scoped
   policies (`auth.uid() = user_id`, or `= id` for `profiles`).
3. **`storage.sql`** — creates the **private** `photos` bucket and the Storage
   policies that restrict each user to objects under their own `{uid}/` prefix.

> Run them once, on a fresh project, in order. They are **not** idempotent — re-running
> a file will error on objects that already exist (`relation ... already exists`,
> `policy ... already exists`). If you need to re-run, drop the affected objects first
> (or reset the database).

## Storage bucket

`storage.sql` creates the `photos` bucket directly via
`insert into storage.buckets (...) values ('photos','photos',false)`. The SQL Editor
runs with elevated privileges, so this insert works there.

If your project blocks that insert, or you prefer the UI: go to **Storage → New bucket**,
name it exactly **`photos`**, and **leave "Public bucket" OFF** (it must stay private).
Then run only the `create policy ...` statements from `storage.sql`.

The bucket **must be private** — the app serves images via signed URLs / the
authenticated client, never by making the bucket public. Storage path convention is
`${userId}/${timelineId}/${photoId}.jpg`; the policy checks the leading `${userId}` segment.

## Verify (Phase 1 acceptance)

After running all three files, confirm the objects exist. Paste into the SQL Editor:

```sql
-- 4 tables, all with rowsecurity = true
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('profiles','timelines','photos','day_entries')
order by tablename;

-- policies: expect 3 on profiles + 4 each on timelines/photos/day_entries (15 total)
select tablename, count(*) as policy_count
from pg_policies
where schemaname = 'public'
group by tablename
order by tablename;

-- 4 storage policies on storage.objects (the "photos storage ..." ones)
select policyname, cmd
from pg_policies
where schemaname = 'storage' and tablename = 'objects'
order by policyname;

-- the private photos bucket
select id, name, public from storage.buckets where id = 'photos';  -- public should be false

-- the signup trigger
select tgname from pg_trigger where tgname = 'on_auth_user_created';
```

Expected: 4 tables (all `rowsecurity = t`), 15 table policies, 4 storage policies,
one `photos` bucket with `public = false`, and the `on_auth_user_created` trigger.

You can also check **Table Editor** (tables visible), **Authentication → Policies**
(RLS on), and **Storage** (private `photos` bucket) in the dashboard.

## Security notes

- All four tables have RLS enabled; every policy scopes to the authenticated owner.
- The bucket is private and namespaced under `${userId}/`, enforced by the storage policy.
- The app only ever uses `EXPO_PUBLIC_SUPABASE_URL` + `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
  **Never put the service-role key in the app** — it bypasses RLS.
