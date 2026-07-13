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

export default function SignIn() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit() {
    setError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }
    setSubmitting(true);
    const { error: signInError } = await signIn(trimmedEmail, password);
    setSubmitting(false);
    // On success the auth state change redirects us out of the (auth) group.
    if (signInError) setError(signInError);
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-paper"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View className="flex-1 justify-center px-6">
        <View className="mx-auto w-full max-w-sm gap-4">
          <View className="gap-1">
            <Text className="text-3xl font-bold text-ink">Welcome back</Text>
            <Text className="text-base text-umber">Sign in to your timelines.</Text>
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
              placeholder="••••••••"
              placeholderTextColor={colors.placeholder}
              secureTextEntry
              autoComplete="current-password"
              textContentType="password"
              editable={!submitting}
              onSubmitEditing={onSubmit}
            />
          </View>

          {error ? <Text className="text-sm text-film">{error}</Text> : null}

          <Pressable
            onPress={onSubmit}
            disabled={submitting}
            accessibilityRole="button"
            accessibilityLabel="Sign in"
            accessibilityState={{ busy: submitting, disabled: submitting }}
            className={`mt-2 flex-row items-center justify-center rounded-lg bg-film px-5 py-3.5 active:opacity-80 ${submitting ? 'opacity-50' : ''}`}
          >
            {submitting ? (
              <ActivityIndicator color={colors.paperRaised} />
            ) : (
              <Text className="text-base font-semibold text-paperRaised">Sign in</Text>
            )}
          </Pressable>

          <View className="flex-row justify-center gap-1">
            <Text className="text-sm text-umber">No account?</Text>
            <Link href="/sign-up" className="text-sm font-semibold text-film">
              Create one
            </Link>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
