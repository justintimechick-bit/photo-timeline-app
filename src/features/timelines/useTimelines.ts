import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/features/auth/useAuth';
import {
  createTimeline,
  deleteTimeline,
  getTimeline,
  listTimelines,
  updateTimeline,
  type CreateTimelineInput,
  type Timeline,
  type UpdateTimelinePatch,
} from './api';

export const timelineKeys = {
  all: ['timelines'] as const,
  list: () => [...timelineKeys.all, 'list'] as const,
  detail: (id: string) => [...timelineKeys.all, 'detail', id] as const,
};

export function useTimelines() {
  return useQuery({ queryKey: timelineKeys.list(), queryFn: listTimelines });
}

export function useTimeline(id: string) {
  return useQuery({
    queryKey: timelineKeys.detail(id),
    queryFn: () => getTimeline(id),
    enabled: Boolean(id),
  });
}

export function useCreateTimeline() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (input: Omit<CreateTimelineInput, 'userId'>) => {
      if (!user) throw new Error('You must be signed in to create a timeline.');
      return createTimeline({ ...input, userId: user.id });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: timelineKeys.list() });
    },
  });
}

export function useUpdateTimeline(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: UpdateTimelinePatch) => updateTimeline(id, patch),
    onSuccess: (updated: Timeline) => {
      queryClient.setQueryData(timelineKeys.detail(id), updated);
      queryClient.invalidateQueries({ queryKey: timelineKeys.list() });
    },
  });
}

export function useDeleteTimeline() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTimeline(id),
    onSuccess: (_result, id) => {
      queryClient.removeQueries({ queryKey: timelineKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: timelineKeys.list() });
    },
  });
}
