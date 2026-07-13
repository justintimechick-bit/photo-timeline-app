import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { env } from './env';

// Platform-aware Supabase client.
// Security note: the anon key is safe to ship; all data access is enforced by
// Row Level Security. Never add the service-role key to this app.
export const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
  auth: {
    // Web persists the session in localStorage by default; native needs AsyncStorage.
    storage: Platform.OS === 'web' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    // Only relevant on web (OAuth/magic-link redirects carry the session in the URL).
    detectSessionInUrl: Platform.OS === 'web',
  },
});

// Native only: tie Supabase's token auto-refresh to app foreground/background (per
// Supabase's React Native guidance) so the refresh timer isn't left running while the
// app is backgrounded. On web the SDK manages this itself via page visibility.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
