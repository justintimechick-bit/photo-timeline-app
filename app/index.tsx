import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/features/auth/useAuth';
import { colors } from '@/theme/tokens';

// Entry redirect: send signed-in users into the app, everyone else to sign-in.
// While the persisted session is still being restored we show a spinner so we
// don't briefly flash the sign-in screen to an already-authenticated user.
export default function Index() {
  const { session, initializing } = useAuth();

  if (initializing) {
    return (
      <View className="flex-1 items-center justify-center bg-paper">
        <ActivityIndicator color={colors.umber} />
      </View>
    );
  }

  return <Redirect href={session ? '/timelines' : '/sign-in'} />;
}
