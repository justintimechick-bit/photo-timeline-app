import { Link } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAuth } from '@/features/auth/useAuth';
import { colors } from '@/theme/tokens';

export default function SignUp() {
  const { signUp } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit() {
    setError(null);
    setNotice(null);
    const trimmedName = displayName.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName) {
      setError('Enter a display name.');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    // Supabase enforces a minimum password length (6 by default); validate here for a
    // friendlier message before the round-trip.
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    const { error: signUpError, needsEmailConfirmation } = await signUp({
      email: trimmedEmail,
      password,
      displayName: trimmedName,
    });
    setSubmitting(false);
    if (signUpError) {
      setError(signUpError);
      return;
    }
    // If email confirmation is on, there's no session yet — tell the user to check email.
    // Otherwise the auth state change redirects us into the app automatically.
    if (needsEmailConfirmation) {
      setNotice('Check your email to confirm your account, then sign in.');
    }
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-paper"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View className="flex-1 justify-center px-6">
        <View className="mx-auto w-full max-w-sm gap-4">
          <View className="gap-1">
            <Text className="text-3xl font-bold text-ink">Create account</Text>
            <Text className="text-base text-umber">Start building your photo timelines.</Text>
          </View>

          <View className="gap-1">
            <Text className="text-sm font-medium text-ink">Display name</Text>
            <TextInput
              className="rounded-lg border border-hairline px-4 py-3 text-base text-ink"
              value={displayName}
              onChangeText={setDisplayName}
              accessibilityLabel="Display name"
              placeholder="Your name"
              placeholderTextColor={colors.placeholder}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              editable={!submitting}
            />
          </View>

          <View className="gap-1">
            <Text className="text-sm font-medium text-ink">Email</Text>
            <TextInput
              className="rounded-lg border border-hairline px-4 py-3 text-base text-ink"
              value={email}
              onChangeText={setEmail}
              accessibilityLabel="Email"
              placeholder="you@example.com"
              placeholderTextColor={colors.placeholder}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              editable={!submitting}
            />
          </View>

          <View className="gap-1">
            <Text className="text-sm font-medium text-ink">Password</Text>
            <TextInput
              className="rounded-lg border border-hairline px-4 py-3 text-base text-ink"
              value={password}
              onChangeText={setPassword}
              accessibilityLabel="Password"
              placeholder="At least 6 characters"
              placeholderTextColor={colors.placeholder}
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
              editable={!submitting}
              onSubmitEditing={onSubmit}
            />
          </View>

          {error ? <Text className="text-sm text-film">{error}</Text> : null}
          {notice ? <Text className="text-sm text-sage">{notice}</Text> : null}

          <Pressable
            onPress={onSubmit}
            disabled={submitting}
            accessibilityRole="button"
            accessibilityLabel="Create account"
            accessibilityState={{ busy: submitting, disabled: submitting }}
            className={`mt-2 flex-row items-center justify-center rounded-lg bg-film px-5 py-3.5 active:opacity-80 ${submitting ? 'opacity-50' : ''}`}
          >
            {submitting ? (
              <ActivityIndicator color={colors.paperRaised} />
            ) : (
              <Text className="text-base font-semibold text-paperRaised">Create account</Text>
            )}
          </Pressable>

          <View className="flex-row justify-center gap-1">
            <Text className="text-sm text-umber">Already have an account?</Text>
            <Link href="/sign-in" className="text-sm font-semibold text-film">
              Sign in
            </Link>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
