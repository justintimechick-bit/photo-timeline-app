import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/features/auth/useAuth';
import { colors } from '@/theme/tokens';

// Authenticated group. Signed-out users are redirected to sign-in; we wait for the
// session restore to finish first so a refresh doesn't bounce a logged-in user out.
export default function AppLayout() {
  const { session, initializing } = useAuth();

  if (initializing) {
    return (
      <View className="flex-1 items-center justify-center bg-paper">
        <ActivityIndicator color={colors.umber} />
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/sign-in" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
