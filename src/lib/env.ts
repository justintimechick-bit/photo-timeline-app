// Reads + validates the public Supabase env vars.
//
// Only EXPO_PUBLIC_* vars are exposed to the client bundle by Expo, and that is
// intentional: the anon key is public by design and all access is gated by RLS.
// The service-role key must NEVER live in this app.
//
// These references must be static property accesses on `process.env` (not dynamic
// lookups) so Expo/Metro can inline them into the bundle at build time.
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

function required(name: string, value: string | undefined): string {
  if (!value || value.trim().length === 0) {
    throw new Error(
      `Missing required env var ${name}. Copy .env.example to .env and fill in your ` +
        `Supabase project URL and anon key, then restart the dev server.`,
    );
  }
  return value.trim();
}

export const env = {
  SUPABASE_URL: required('EXPO_PUBLIC_SUPABASE_URL', SUPABASE_URL),
  SUPABASE_ANON_KEY: required('EXPO_PUBLIC_SUPABASE_ANON_KEY', SUPABASE_ANON_KEY),
} as const;
