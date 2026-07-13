import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/features/auth/useAuth';
import { colors } from '@/theme/tokens';

// Auth screens (sign-in / sign-up). If a session already exists, bounce into the app.
export default function AuthLayout() {
  const { session, initializing } = useAuth();

  if (initializing) {
    return (
      <View className="flex-1 items-center justify-center bg-paper">
        <ActivityIndicator color={colors.umber} />
      </View>
    );
  }

  if (session) {
    return <Redirect href="/timelines" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
