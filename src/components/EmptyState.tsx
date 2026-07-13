import { Pressable, Text, View } from 'react-native';

type EmptyStateProps = {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
};

/** Centered placeholder for empty / error states, with an optional primary action. */
export function EmptyState({ title, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center gap-3 px-8">
      <Text className="text-center text-xl font-semibold text-ink">{title}</Text>
      {message ? (
        <Text className="text-center text-base text-umber">{message}</Text>
      ) : null}
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          className="mt-2 rounded-lg bg-film px-5 py-3 active:opacity-80"
        >
          <Text className="text-base font-semibold text-paperRaised">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
