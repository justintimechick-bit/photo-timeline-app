import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LocationBadge } from '@/components/LocationBadge';
import { PhotoPrint, PRINT_MAT, tiltForId } from '@/components/PhotoPrint';
import { formatClockTime, formatDayStamp, formatWeekday } from '@/features/photos/date';
import { useTimelinePhotos } from '@/features/photos/useDayPhotos';
import { useDayEntry, useUpsertDayEntry } from '@/features/dayEntries/useDayEntry';
import { colors } from '@/theme/tokens';
import { typography } from '@/theme/typography';

const GRID_GAP = 10;
const GRID_PADDING = 20;
const MIN_THUMB = 140;
const MAX_CONTENT = 820; // centered column on wide screens, echoing the timeline spine view

export default function DayDetail() {
  const { timelineId, date } = useLocalSearchParams<{ timelineId: string; date: string }>();
  const photos = useTimelinePhotos(timelineId);
  const dayEntry = useDayEntry(timelineId, date);
  const upsert = useUpsertDayEntry(timelineId);

  const dayPhotos = useMemo(
    () => (photos.data ?? []).filter((p) => p.local_date === date),
    [photos.data, date],
  );
  const coords = useMemo(
    () => dayPhotos.find((p) => p.latitude != null && p.longitude != null) ?? null,
    [dayPhotos],
  );

  const { width: windowWidth } = useWindowDimensions();
  const gridWidth = Math.min(windowWidth, MAX_CONTENT);
  const columns = Math.min(6, Math.max(3, Math.floor(gridWidth / (MIN_THUMB + GRID_GAP))));
  const slot = Math.floor((gridWidth - GRID_PADDING * 2 - GRID_GAP * (columns - 1)) / columns);

  const [description, setDescription] = useState('');
  const [initialized, setInitialized] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Initialize the field once the entry has loaded (null = no entry yet).
  useEffect(() => {
    if (!initialized && dayEntry.isSuccess) {
      setDescription(dayEntry.data?.description ?? '');
      setInitialized(true);
    }
  }, [initialized, dayEntry.isSuccess, dayEntry.data]);

  const savedValue = dayEntry.data?.description ?? '';
  const dirty = initialized && description !== savedValue;

  async function save() {
    if (!dirty) return;
    setSaveError(null);
    try {
      await upsert.mutateAsync({ entryDate: date, description });
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Could not save the description.');
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-paper" edges={['top']}>
      <View className="flex-row items-center justify-between px-5 py-2">
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={8}
          className="active:opacity-60"
        >
          <Text className="text-base text-umber">Back</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          data={dayPhotos}
          key={`grid-${columns}`}
          numColumns={columns}
          keyExtractor={(p) => p.id}
          columnWrapperStyle={{ gap: GRID_GAP, paddingHorizontal: GRID_PADDING }}
          contentContainerStyle={{
            width: '100%',
            maxWidth: MAX_CONTENT,
            alignSelf: 'center',
            gap: 18,
            paddingBottom: 48,
          }}
          ListHeaderComponent={
            <View className="gap-3 px-5 pb-1 pt-1">
              <Text style={[typography.caption, styles.kicker]}>
                {formatWeekday(date).toUpperCase()}
              </Text>
              <Text style={typography.screenTitle}>{formatDayStamp(date)}</Text>

              <View style={styles.metaRow}>
                <Text style={typography.caption}>
                  {dayPhotos.length} {dayPhotos.length === 1 ? 'photo' : 'photos'}
                </Text>
                {coords ? (
                  <LocationBadge latitude={coords.latitude} longitude={coords.longitude} />
                ) : null}
              </View>

              {/* The day's journal entry. */}
              <View className="mt-2 gap-2">
                <View style={styles.metaRow}>
                  <Text style={[typography.caption, styles.kicker]}>THE DAY</Text>
                  {dirty ? (
                    <Text style={typography.caption}>Unsaved</Text>
                  ) : initialized && description ? (
                    <Text style={[typography.caption, { color: colors.sage }]}>Saved</Text>
                  ) : null}
                </View>
                <TextInput
                  style={[typography.body, styles.journal]}
                  value={description}
                  onChangeText={setDescription}
                  onBlur={save}
                  editable={initialized && !upsert.isPending}
                  accessibilityLabel="Day description"
                  placeholder="Write about this day…"
                  placeholderTextColor={colors.placeholder}
                  multiline
                  textAlignVertical="top"
                />
                {saveError ? <Text className="text-sm text-film">{saveError}</Text> : null}
                <Pressable
                  onPress={save}
                  disabled={!dirty || upsert.isPending}
                  accessibilityRole="button"
                  accessibilityLabel="Save description"
                  accessibilityState={{ busy: upsert.isPending, disabled: !dirty || upsert.isPending }}
                  className={`mt-1 flex-row items-center justify-center rounded-lg bg-film px-5 py-3 active:opacity-80 ${
                    !dirty || upsert.isPending ? 'opacity-50' : ''
                  }`}
                >
                  {upsert.isPending ? (
                    <ActivityIndicator color={colors.paperRaised} />
                  ) : (
                    <Text style={[typography.button, { color: colors.paperRaised }]}>Save description</Text>
                  )}
                </Pressable>
              </View>
            </View>
          }
          renderItem={({ item }) => {
            // Times are stored timezone-naive; manual-dated photos have no real capture time.
            const time = item.taken_at_source === 'manual' ? null : formatClockTime(item.taken_at);
            return (
              <View style={{ width: slot }} className="items-center gap-1">
                <PhotoPrint
                  uri={item.signedUrl}
                  size={slot - PRINT_MAT * 2}
                  tilt={tiltForId(item.id, 1.5)}
                  accessibilityLabel={item.original_filename ?? `Photo from ${item.local_date}`}
                />
                {time ? (
                  <Text style={typography.caption} numberOfLines={1}>
                    {time}
                  </Text>
                ) : null}
              </View>
            );
          }}
          ListEmptyComponent={
            photos.isLoading ? (
              <View className="items-center py-10">
                <ActivityIndicator color={colors.umber} />
              </View>
            ) : (
              <View className="px-5 py-10">
                <Text style={[typography.body, { textAlign: 'center', color: colors.umber }]}>
                  No photos for this day.
                </Text>
              </View>
            )
          }
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  kicker: { letterSpacing: 2 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  journal: {
    minHeight: 132,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.paperRaised,
    paddingHorizontal: 14,
    paddingVertical: 12,
    lineHeight: 24,
  },
});
