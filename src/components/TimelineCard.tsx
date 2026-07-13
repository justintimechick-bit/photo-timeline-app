import { Pressable, Text, View } from 'react-native';

import { TIMELINE_CATEGORIES, type Timeline } from '@/features/timelines/api';

function categoryLabel(value: string): string {
  return TIMELINE_CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

type TimelineCardProps = {
  timeline: Timeline;
  onPress: () => void;
};

export function TimelineCard({ timeline, onPress }: TimelineCardProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open timeline ${timeline.name}`}
      className="rounded-xl border border-hairline bg-paperRaised p-4 active:opacity-70"
    >
      <View className="flex-row items-start justify-between gap-3">
        <Text className="flex-1 text-lg font-semibold text-ink" numberOfLines={1}>
          {timeline.name}
        </Text>
        <View className="rounded-full bg-hairline px-2.5 py-1">
          <Text className="text-xs font-medium text-umber">
            {categoryLabel(timeline.category)}
          </Text>
        </View>
      </View>
      {timeline.description ? (
        <Text className="mt-1 text-sm text-umber" numberOfLines={2}>
          {timeline.description}
        </Text>
      ) : null}
    </Pressable>
  );
}
