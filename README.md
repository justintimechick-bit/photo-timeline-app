# Photo Timeline

A cross-platform (web + iOS + Android) app built with Expo where a signed-in user
owns multiple named **timelines** of photos grouped by **the day they were taken**, with
per-day **locations** (from photo GPS) and editable **descriptions**. Backend is Supabase
(Auth, Postgres, Storage) with Row Level Security on all access.

> **Status: Milestone 1 complete** (auth, timelines CRUD, HEIC/EXIF photo upload,
> day-grouped timeline view with day detail, descriptions, and location).

## Stack

- **Expo SDK 57** + **Expo Router** (file-based routing), TypeScript (strict),
  React Native + React Native Web — one codebase for web, iOS, Android.
- **Supabase** — Auth (email/password), Postgres (metadata), Storage (images), RLS.
- **@tanstack/react-query** — server-state caching + mutations.
- **NativeWind** (Tailwind for RN) — styling on web + native.
- **exifr** + **heic-to** (web) / **expo-image-picker** + **expo-image-manipulator** (native)
  for the HEIC/EXIF pipeline.

## Getting started

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Set up Supabase** (one time): create a project at [supabase.com](https://supabase.com),
   then in the SQL Editor run, in order, the files in [`supabase/`](supabase/):
   `schema.sql` → `policies.sql` → `storage.sql`. See [`supabase/README.md`](supabase/README.md)
   for the run order, the private `photos` bucket, and verification queries.
3. **Configure env** — copy the example and fill in your project's values
   (Project Settings → API):
   ```bash
   cp .env.example .env
   ```
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://<your-ref>.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-public-key>
   ```
   Only these public values live in the client (the anon key is public by design;
   security comes from RLS). **Never put the Supabase service-role key in this app.**
4. **Run:**
   ```bash
   npx expo start --web     # web
   npx expo start           # then open in Expo Go / a dev build on a device
   ```

## What it does

- **Auth** — email/password sign-up (with display name), sign-in, sign-out; session
  persists across refresh; protected routes redirect signed-out users to sign-in.
- **Timelines** — create/list/edit/delete multiple named timelines, each with a category.
- **Photos** — add HEIC or JPEG photos; capture date + GPS are read from EXIF when present,
  with a manual-date prompt when absent. Images are normalized to JPEG for display/upload.
- **Timeline view** — photos grouped by the day they were taken (newest first). On
  **desktop/web**, hovering a day previews its photos; on **mobile**, tapping opens it.
- **Day detail** — all photos for a day, an editable description (saved to `day_entries`),
  and a location badge linking to Google Maps when coordinates exist.

## Project layout

- `app/` — Expo Router routes (auth group, app group, timelines, day detail).
- `src/lib/` — env validation + the platform-aware Supabase client.
- `src/features/` — `auth`, `timelines`, `photos` (incl. platform-split `metadata.*`),
  `dayEntries`.
- `src/components/` — shared UI (`TimelineCard`, `DayRow`, `PhotoThumb`, `LocationBadge`,
  `EmptyState`).
- `supabase/` — SQL to run in the Supabase SQL editor + its README.

## Assumptions & limitations (Milestone 1)

Behavior here is best-effort by design; these are known simplifications:

- **EXIF / GPS are not guaranteed.** Some devices/tools don't record or strip them. Missing
  capture date → the app prompts for a date; missing GPS → no location badge. On iOS the
  picker doesn't always surface GPS.
- **HEIC handling.** Browsers can't render HEIC and HEIC→JPEG conversion discards metadata,
  so metadata is always read from the original file **before** converting. On web, `exifr`
  cannot parse the HEIF `Exif`-item wrapper, so we extract the raw TIFF block from the file
  and parse that. **The original HEIC is not preserved** — only the converted JPEG is stored
  (a deliberate Milestone-1 decision).
- **Timezones.** EXIF capture times are timezone-naive. `local_date` (used for grouping) is
  taken from the recorded calendar date **as-is**, with no zone conversion; `taken_at` is
  stored best-effort. A later milestone can refine using `OffsetTimeOriginal`.
- **Location.** Shown as coordinates + a Google Maps link only — no in-app map rendering and
  no reverse geocoding (place names) yet.
- **No image downscaling** yet; large photos upload at full size (JPEG, quality ~0.9).
- **Deleting a timeline** cascades its DB rows (photos, day entries) but leaves the image
  files in Storage orphaned.
- **Signed URLs** for private images expire after ~1h; the app re-signs while a screen is open.

## Security

- RLS is enabled on every table; policies scope to the authenticated owner
  (`auth.uid() = user_id`, or `= id` for profiles).
- The Storage bucket is **private**; objects are namespaced under `${userId}/` and served via
  short-lived signed URLs.
- Only `EXPO_PUBLIC_SUPABASE_URL` + `EXPO_PUBLIC_SUPABASE_ANON_KEY` are in the client. The
  service-role key must never be added to the app.

## Future milestones (out of scope for Milestone 1)

Map rendering; reverse geocoding (GPS → place name); tagging people/subjects within a
timeline; sharing/collaboration between users; offline caching & sync; push notifications;
EAS Build + App Store/Play packaging; bulk import; video / Live Photos; search; preserving
the original HEIC alongside the JPEG.
