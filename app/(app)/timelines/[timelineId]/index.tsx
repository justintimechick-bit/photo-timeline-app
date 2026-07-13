import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { TimelineSpine } from '@/components/TimelineSpine';
import { TIMELINE_CATEGORIES } from '@/features/timelines/api';
import { useTimeline } from '@/features/timelines/useTimelines';
import { useDayEntries } from '@/features/dayEntries/useDayEntry';
import {
  isValidLocalDateString,
  toLocalDateString,
  todayLocalDateString,
} from '@/features/photos/date';
import { pickAndExtract, type ExtractedPhoto } from '@/features/photos/metadata';
import { groupPhotosByDay, useTimelinePhotos, useUploadPhotos } from '@/features/photos/useDayPhotos';
import { colors } from '@/theme/tokens';
import { typography } from '@/theme/typography';

function categoryLabel(value: string): string {
  return TIMELINE_CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

export default function TimelineDetail() {
  const { timelineId } = useLocalSearchParams<{ timelineId: string }>();
  const { data: timeline, isLoading, isError, error } = useTimeline(timelineId);
  const photos = useTimelinePhotos(timelineId);
  const dayEntries = useDayEntries(timelineId);
  const uploadPhotos = useUploadPhotos(timelineId);

  const days = useMemo(() => groupPhotosByDay(photos.data ?? []), [photos.data]);
  const descriptionByDate = useMemo(() => {
    const map: Record<string, string | null> = {};
    for (const entry of dayEntries.data ?? []) map[entry.entry_date] = entry.description;
    return map;
  }, [dayEntries.data]);

  const [picking, setPicking] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Manual-date fallback state (for photos with no EXIF date).
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [dateInput, setDateInput] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);
  const [pendingDated, setPendingDated] = useState<ExtractedPhoto[]>([]);
  const [pendingUndated, setPendingUndated] = useState<ExtractedPhoto[]>([]);

  const busy = picking || uploadPhotos.isPending;

  function openDay(date: string) {
    router.push({ pathname: '/timelines/[timelineId]/day/[date]', params: { timelineId, date } });
  }

  async function runUpload(items: { photo: ExtractedPhoto; localDate: string }[]) {
    setUploadError(null);
    try {
      await uploadPhotos.mutateAsync(items);
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : 'Some photos failed to upload.');
    }
  }

  async function onAddPhotos() {
    setUploadError(null);
    setPicking(true);
    try {
      const extracted = await pickAndExtract();
      if (extracted.length === 0) return;
      const dated = extracted.filter((p) => p.takenAt);
      const undated = extracted.filter((p) => !p.takenAt);

      if (undated.length > 0) {
        setPendingDated(dated);
        setPendingUndated(undated);
        setDateInput(todayLocalDateString());
        setDateError(null);
        setDateModalOpen(true);
        return;
      }

      await runUpload(dated.map((p) => ({ photo: p, localDate: toLocalDateString(p.takenAt as Date) })));
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : 'Could not add photos.');
    } finally {
      setPicking(false);
    }
  }

  async function confirmManualDate() {
    const value = dateInput.trim();
    if (!isValidLocalDateString(value)) {
      setDateError('Enter a valid date as YYYY-MM-DD.');
      return;
    }
    const items = [
      ...pendingDated.map((p) => ({ photo: p, localDate: toLocalDateString(p.takenAt as Date) })),
      ...pendingUndated.map((p) => ({ photo: p, localDate: value })),
    ];
    setDateModalOpen(false);
    setPendingDated([]);
    setPendingUndated([]);
    await runUpload(items);
  }

  async function cancelManualDate() {
    const dated = pendingDated;
    setDateModalOpen(false);
    setPendingDated([]);
    setPendingUndated([]);
    if (dated.length > 0) {
      await runUpload(dated.map((p) => ({ photo: p, localDate: toLocalDateString(p.takenAt as Date) })));
    }
  }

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

  const header = (
    <View className="gap-3 px-5 pb-3 pt-2">
      <View className="flex-row items-center gap-3">
        <Text className="flex-1" style={typography.screenTitle}>{timeline.name}</Text>
        <View className="rounded-full bg-hairline px-3 py-1">
          <Text className="text-xs font-medium text-umber">
            {categoryLabel(timeline.category)}
          </Text>
        </View>
      </View>
      {timeline.description ? (
        <Text className="text-base text-umber">{timeline.description}</Text>
      ) : null}

      <Pressable
        onPress={onAddPhotos}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel="Add photos"
        accessibilityState={{ busy, disabled: busy }}
        className={`mt-1 flex-row items-center justify-center gap-2 rounded-lg bg-film px-5 py-3.5 active:opacity-80 ${
          busy ? 'opacity-50' : ''
        }`}
      >
        {busy ? <ActivityIndicator color={colors.paperRaised} /> : null}
        <Text className="text-base font-semibold text-paperRaised">
          {uploadPhotos.isPending ? 'Uploading…' : picking ? 'Selecting…' : 'Add photos'}
        </Text>
      </Pressable>

      {uploadError ? <Text className="text-sm text-film">{uploadError}</Text> : null}

      {days.length > 0 ? (
        <Text className="mt-1 text-xs text-umber">
          Grouped by the day each photo was taken. Hover a day to preview; open it to add a
          description.
        </Text>
      ) : null}
    </View>
  );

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
        <Pressable
          onPress={() =>
            router.push({ pathname: '/timelines/[timelineId]/settings', params: { timelineId } })
          }
          accessibilityRole="button"
          accessibilityLabel="Timeline settings"
          hitSlop={8}
          className="active:opacity-60"
        >
          <Text className="text-base font-medium text-ink">Settings</Text>
        </Pressable>
      </View>

      <TimelineSpine
        days={days}
        descriptionByDate={descriptionByDate}
        onOpenDay={openDay}
        ListHeaderComponent={header}
        ListEmptyComponent={
          photos.isLoading ? (
            <View className="items-center py-10">
              <ActivityIndicator color={colors.umber} />
            </View>
          ) : (
            <View className="px-5 py-10">
              <Text className="text-center text-sm text-umber">
                No photos yet. Tap “Add photos” to upload — HEIC and JPEG are both supported.
              </Text>
            </View>
          )
        }
      />

      <Modal
        visible={dateModalOpen}
        transparent
        animationType="fade"
        onRequestClose={cancelManualDate}
      >
        <View className="flex-1 items-center justify-center bg-ink/40 px-6">
          <View className="w-full max-w-sm gap-3 rounded-2xl bg-paperRaised p-5">
            <Text className="text-lg font-semibold text-ink">Add a date</Text>
            <Text className="text-sm text-umber">
              {pendingUndated.length} photo{pendingUndated.length === 1 ? '' : 's'} had no capture
              date in the file. Enter the date they were taken.
            </Text>
            <TextInput
              className="rounded-lg border border-hairline px-4 py-3 text-base text-ink"
              value={dateInput}
              onChangeText={setDateInput}
              accessibilityLabel="Capture date"
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.placeholder}
              autoCapitalize="none"
              keyboardType="numbers-and-punctuation"
            />
            {dateError ? <Text className="text-sm text-film">{dateError}</Text> : null}
            <View className="mt-1 flex-row gap-2">
              <Pressable
                onPress={cancelManualDate}
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                className="flex-1 items-center rounded-lg border border-hairline px-4 py-3 active:opacity-70"
              >
                <Text className="text-base font-medium text-ink">Cancel</Text>
              </Pressable>
              <Pressable
                onPress={confirmManualDate}
                accessibilityRole="button"
                accessibilityLabel="Confirm date and upload"
                className="flex-1 items-center rounded-lg bg-film px-4 py-3 active:opacity-80"
              >
                <Text className="text-base font-semibold text-paperRaised">Upload</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
