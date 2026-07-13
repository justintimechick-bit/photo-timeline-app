import { router } from 'expo-router';
import { useState } from 'react';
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

import { TIMELINE_CATEGORIES, type TimelineCategory } from '@/features/timelines/api';
import { useCreateTimeline } from '@/features/timelines/useTimelines';
import { colors } from '@/theme/tokens';

export default function NewTimeline() {
  const create = useCreateTimeline();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TimelineCategory>('other');
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    setError(null);
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a name for your timeline.');
      return;
    }
    try {
      await create.mutateAsync({ name: trimmed, description, category });
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the timeline.');
    }
  }

  const submitting = create.isPending;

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
        <Text className="text-base font-semibold text-ink">New timeline</Text>
        {/* Spacer to keep the title centered. */}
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
              editable={!submitting}
              autoFocus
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
              editable={!submitting}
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
                    disabled={submitting}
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

          {error ? <Text className="text-sm text-film">{error}</Text> : null}

          <Pressable
            onPress={onSubmit}
            disabled={submitting}
            accessibilityRole="button"
            accessibilityLabel="Create timeline"
            accessibilityState={{ busy: submitting, disabled: submitting }}
            className={`flex-row items-center justify-center rounded-lg bg-film px-5 py-3.5 active:opacity-80 ${
              submitting ? 'opacity-50' : ''
            }`}
          >
            {submitting ? (
              <ActivityIndicator color={colors.paperRaised} />
            ) : (
              <Text className="text-base font-semibold text-paperRaised">Create timeline</Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
