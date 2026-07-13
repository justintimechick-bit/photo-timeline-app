import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { TIMELINE_CATEGORIES, type TimelineCategory } from '@/features/timelines/api';
import {
  useDeleteTimeline,
  useTimeline,
  useUpdateTimeline,
} from '@/features/timelines/useTimelines';
import { colors } from '@/theme/tokens';

export default function TimelineSettings() {
  const { timelineId } = useLocalSearchParams<{ timelineId: string }>();
  const { data: timeline, isLoading, isError, error } = useTimeline(timelineId);
  const update = useUpdateTimeline(timelineId);
  const remove = useDeleteTimeline();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TimelineCategory>('other');
  const [initialized, setInitialized] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  // Prefill the form once, when the timeline first loads (don't clobber user edits on refetch).
  useEffect(() => {
    if (timeline && !initialized) {
      setName(timeline.name);
      setDescription(timeline.description ?? '');
      setCategory((timeline.category as TimelineCategory) ?? 'other');
      setInitialized(true);
    }
  }, [timeline, initialized]);

  async function onSave() {
    setFormError(null);
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError('Enter a name for your timeline.');
      return;
    }
    try {
      await update.mutateAsync({ name: trimmed, description, category });
      router.back();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not save changes.');
    }
  }

  async function onDelete() {
    setFormError(null);
    try {
      await remove.mutateAsync(timelineId);
      // Can't return to the deleted timeline's detail — reset to the list.
      router.replace('/timelines');
    } catch (e) {
      setConfirmingDelete(false);
      setFormError(e instanceof Error ? e.message : 'Could not delete the timeline.');
    }
  }

  const busy = update.isPending || remove.isPending;

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-paper">
        <ActivityIndicator color={colors.umber} />
      </SafeAreaView>
    );
  }

  if (isError || !timeline) {
    return (
      <SafeAreaView className="flex-1 bg-paper" edges={['top']}>
        <EmptyState
          title="Timeline not found"
          message={error instanceof Error ? error.message : 'It may have been deleted.'}
          actionLabel="Back to timelines"
          onAction={() => router.replace('/timelines')}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-paper" edges={['top']}>
      <View className="flex-row items-center justify-between px-5 py-2">
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Cancel"
          hitSlop={8}
          className="active:opacity-60"
        >
          <Text className="text-base text-umber">Cancel</Text>
        </Pressable>
        <Text className="text-base font-semibold text-ink">Timeline settings</Text>
        <View className="w-14" />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={{ padding: 20, gap: 20 }} keyboardShouldPersistTaps="handled">
          <View className="gap-1">
            <Text className="text-sm font-medium text-ink">Name</Text>
            <TextInput
              className="rounded-lg border border-hairline px-4 py-3 text-base text-ink"
              value={name}
              onChangeText={setName}
              accessibilityLabel="Timeline name"
              placeholder="e.g. Family, Europe 2025"
              placeholderTextColor={colors.placeholder}
              editable={!busy}
            />
          </View>

          <View className="gap-1">
            <Text className="text-sm font-medium text-ink">Description (optional)</Text>
            <TextInput
              className="min-h-[88px] rounded-lg border border-hairline px-4 py-3 text-base text-ink"
              value={description}
              onChangeText={setDescription}
              accessibilityLabel="Timeline description"
              placeholder="What is this timeline about?"
              placeholderTextColor={colors.placeholder}
              editable={!busy}
              multiline
              textAlignVertical="top"
            />
          </View>

          <View className="gap-2">
            <Text className="text-sm font-medium text-ink">Category</Text>
            <View className="flex-row flex-wrap gap-2">
              {TIMELINE_CATEGORIES.map((c) => {
                const selected = c.value === category;
                return (
                  <Pressable
                    key={c.value}
                    onPress={() => setCategory(c.value)}
                    disabled={busy}
                    accessibilityRole="button"
                    accessibilityLabel={`Category ${c.label}`}
                    accessibilityState={{ selected }}
                    className={`rounded-full border px-4 py-2 ${
                      selected ? 'border-film bg-film' : 'border-hairline bg-paperRaised'
                    }`}
                  >
                    <Text
                      className={`text-sm font-medium ${selected ? 'text-paperRaised' : 'text-ink'}`}
                    >
                      {c.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {formError ? <Text className="text-sm text-film">{formError}</Text> : null}

          <Pressable
            onPress={onSave}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Save changes"
            accessibilityState={{ busy: update.isPending, disabled: busy }}
            className={`flex-row items-center justify-center rounded-lg bg-film px-5 py-3.5 active:opacity-80 ${
              busy ? 'opacity-50' : ''
            }`}
          >
            {update.isPending ? (
              <ActivityIndicator color={colors.paperRaised} />
            ) : (
              <Text className="text-base font-semibold text-paperRaised">Save changes</Text>
            )}
          </Pressable>

          {/* Danger zone: two-step delete confirm (works on web + native, unlike Alert). */}
          <View className="mt-4 gap-2 border-t border-hairline pt-6">
            {!confirmingDelete ? (
              <Pressable
                onPress={() => setConfirmingDelete(true)}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel="Delete timeline"
                className="items-center rounded-lg border border-film px-5 py-3 active:opacity-70"
              >
                <Text className="text-base font-semibold text-film">Delete timeline</Text>
              </Pressable>
            ) : (
              <View className="gap-2 rounded-lg border border-film bg-paperRaised p-4">
                <Text className="text-sm text-ink">
                  Delete “{timeline.name}”? This also removes its photos and day entries and
                  can’t be undone.
                </Text>
                <View className="flex-row gap-2">
                  <Pressable
                    onPress={() => setConfirmingDelete(false)}
                    disabled={busy}
                    accessibilityRole="button"
                    accessibilityLabel="Cancel delete"
                    className="flex-1 items-center rounded-lg border border-hairline px-4 py-3 active:opacity-70"
                  >
                    <Text className="text-base font-medium text-ink">Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={onDelete}
                    disabled={busy}
                    accessibilityRole="button"
                    accessibilityLabel="Confirm delete timeline"
                    accessibilityState={{ busy: remove.isPending, disabled: busy }}
                    className={`flex-1 flex-row items-center justify-center rounded-lg bg-film px-4 py-3 active:opacity-80 ${
                      busy ? 'opacity-50' : ''
                    }`}
                  >
                    {remove.isPending ? (
                      <ActivityIndicator color={colors.paperRaised} />
                    ) : (
                      <Text className="text-base font-semibold text-paperRaised">Delete</Text>
                    )}
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
