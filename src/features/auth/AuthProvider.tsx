import type { Session, User } from '@supabase/supabase-js';
import { createContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { supabase } from '@/lib/supabase';

export type SignUpParams = {
  email: string;
  password: string;
  displayName: string;
};

export type AuthResult = { error: string | null };

export type AuthContextValue = {
  /** Current Supabase session, or null when signed out. */
  session: Session | null;
  /** Convenience accessor for the signed-in user. */
  user: User | null;
  /** True until the persisted session has been restored on startup. */
  initializing: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (params: SignUpParams) => Promise<AuthResult & { needsEmailConfirmation: boolean }>;
  signOut: () => Promise<AuthResult>;
};

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let mounted = true;

    // Restore any persisted session on startup (localStorage on web, AsyncStorage on native).
    // Always clear `initializing` — even on error — so the app can never get stuck on the
    // startup spinner (`initializing` is the sole gate for every route guard).
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) console.warn('[auth] getSession failed:', error.message);
        setSession(data.session);
      })
      .catch((e) => {
        console.warn('[auth] getSession threw:', e);
      })
      .finally(() => {
        if (mounted) setInitializing(false);
      });

    // Keep local state in sync with sign-in / sign-out / token-refresh events.
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      initializing,
      async signIn(email, password) {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        return { error: error?.message ?? null };
      },
      async signUp({ email, password, displayName }) {
        // display_name is passed through to auth.users.raw_user_meta_data, which the
        // handle_new_user() trigger reads to populate the profiles row on signup.
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim() } },
        });
        if (error) return { error: error.message, needsEmailConfirmation: false };
        // GoTrue anti-enumeration: signing up with an email that already exists returns
        // HTTP 200 with a *decoy* user whose `identities` array is empty (no error, no
        // session). Detect that and steer the user to sign in, instead of showing a
        // misleading "check your email" dead-end.
        const identityCount = data.user?.identities?.length ?? 0;
        if (data.user && identityCount === 0) {
          return {
            error: 'An account with this email already exists. Try signing in.',
            needsEmailConfirmation: false,
          };
        }
        // "Confirm email" enabled: a genuine new user has no session until the email
        // link is clicked. Surface that to the UI.
        const needsEmailConfirmation = !data.session && !!data.user && identityCount > 0;
        return { error: null, needsEmailConfirmation };
      },
      async signOut() {
        const { error } = await supabase.auth.signOut();
        return { error: error?.message ?? null };
      },
    }),
    [session, initializing],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
