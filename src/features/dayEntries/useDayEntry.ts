import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/features/auth/useAuth';
import { getDayEntry, listDayEntries, upsertDayEntry, type DayEntry } from './api';

export const dayEntryKeys = {
  all: ['dayEntries'] as const,
  timeline: (timelineId: string) => [...dayEntryKeys.all, 'timeline', timelineId] as const,
  detail: (timelineId: string, date: string) =>
    [...dayEntryKeys.all, 'detail', timelineId, date] as const,
};

/** All day entries for a timeline (used by the day-grouped list for description snippets). */
export function useDayEntries(timelineId: string) {
  return useQuery({
    queryKey: dayEntryKeys.timeline(timelineId),
    queryFn: () => listDayEntries(timelineId),
    enabled: Boolean(timelineId),
  });
}

export function useDayEntry(timelineId: string, entryDate: string) {
  return useQuery({
    queryKey: dayEntryKeys.detail(timelineId, entryDate),
    queryFn: () => getDayEntry(timelineId, entryDate),
    enabled: Boolean(timelineId && entryDate),
  });
}

export function useUpsertDayEntry(timelineId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (params: { entryDate: string; description: string | null }) => {
      if (!user) throw new Error('You must be signed in to edit a day.');
      return upsertDayEntry({ ...params, userId: user.id, timelineId });
    },
    onSuccess: (entry: DayEntry) => {
      queryClient.setQueryData(dayEntryKeys.detail(timelineId, entry.entry_date), entry);
      queryClient.invalidateQueries({ queryKey: dayEntryKeys.timeline(timelineId) });
    },
  });
}
