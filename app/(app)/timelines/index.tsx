import { router } from 'expo-router';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { TimelineCard } from '@/components/TimelineCard';
import { useAuth } from '@/features/auth/useAuth';
import { useTimelines } from '@/features/timelines/useTimelines';
import { colors } from '@/theme/tokens';

export default function TimelinesList() {
  const { signOut } = useAuth();
  const { data, isLoading, isError, error, refetch, isRefetching } = useTimelines();

  function openTimeline(id: string) {
    router.push({ pathname: '/timelines/[timelineId]', params: { timelineId: id } });
  }

  const hasTimelines = !!data && data.length > 0;

  return (
    <SafeAreaView className="flex-1 bg-paper" edges={['top']}>
      <View className="flex-row items-center justify-between px-5 pb-2 pt-2">
        <Text className="text-3xl font-bold text-ink">Timelines</Text>
        <Pressable
          onPress={() => signOut()}
          accessibilityRole="button"
          accessibilityLabel="Sign out"
          hitSlop={8}
          className="active:opacity-60"
        >
          <Text className="text-sm font-medium text-umber">Sign out</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={colors.umber} />
        </View>
      ) : isError ? (
        <EmptyState
          title="Couldn't load timelines"
          message={error instanceof Error ? error.message : 'Please try again.'}
          actionLabel="Retry"
          onAction={() => refetch()}
        />
      ) : !hasTimelines ? (
        <EmptyState
          title="No timelines yet"
          message="Create your first timeline to start grouping photos by the day they were taken."
          actionLabel="New timeline"
          onAction={() => router.push('/timelines/new')}
        />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(t) => t.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 112 }}
          ItemSeparatorComponent={() => <View className="h-3" />}
          renderItem={({ item }) => (
            <TimelineCard timeline={item} onPress={() => openTimeline(item.id)} />
          )}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
        />
      )}

      {/* Persistent "New timeline" CTA. The empty state carries its own button, so this
          only shows once at least one timeline exists. */}
      {hasTimelines ? (
        <View className="absolute bottom-0 left-0 right-0 border-t border-hairline bg-paper px-5 pb-6 pt-3">
          <Pressable
            onPress={() => router.push('/timelines/new')}
            accessibilityRole="button"
            accessibilityLabel="New timeline"
            className="items-center rounded-lg bg-film px-5 py-3.5 active:opacity-80"
          >
            <Text className="text-base font-semibold text-paperRaised">New timeline</Text>
          </Pressable>
        </View>
      ) : null}
    </SafeAreaView>
  );
}
