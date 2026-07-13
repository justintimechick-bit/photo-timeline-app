import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/features/auth/useAuth';
import { createSignedUrls, listTimelinePhotos, type Photo } from './api';
import { uploadExtractedPhoto, type UploadItem } from './upload';

export type PhotoWithUrl = Photo & { signedUrl: string | null };

export type DayGroup = {
  date: string; // 'YYYY-MM-DD'
  photos: PhotoWithUrl[];
  coords: { latitude: number; longitude: number } | null;
};

/**
 * Group a (newest-first) photo list by local_date into day buckets, newest day first.
 * `coords` is the first photo of the day that has GPS, used for the day's location badge.
 */
export function groupPhotosByDay(photos: PhotoWithUrl[]): DayGroup[] {
  const byDate = new Map<string, PhotoWithUrl[]>();
  for (const photo of photos) {
    const bucket = byDate.get(photo.local_date);
    if (bucket) bucket.push(photo);
    else byDate.set(photo.local_date, [photo]); // first-seen order = newest-first (input is sorted)
  }
  return Array.from(byDate, ([date, dayPhotos]) => {
    const located = dayPhotos.find((p) => p.latitude != null && p.longitude != null);
    return {
      date,
      photos: dayPhotos,
      coords: located ? { latitude: located.latitude as number, longitude: located.longitude as number } : null,
    };
  });
}

export const photoKeys = {
  all: ['photos'] as const,
  timeline: (timelineId: string) => [...photoKeys.all, 'timeline', timelineId] as const,
};

async function listTimelinePhotosWithUrls(timelineId: string): Promise<PhotoWithUrl[]> {
  const photos = await listTimelinePhotos(timelineId);
  if (photos.length === 0) return [];
  const urls = await createSignedUrls(photos.map((p) => p.storage_path));
  return photos.map((p) => ({ ...p, signedUrl: urls[p.storage_path] ?? null }));
}

/**
 * Photos for a timeline, each with a signed display URL. Signed URLs expire after 1h;
 * `refetchInterval` re-signs them (~50 min) while the screen is mounted so long-open
 * screens don't end up with dead URLs, and `staleTime` avoids redundant refetches on
 * remount within that window.
 */
export function useTimelinePhotos(timelineId: string) {
  return useQuery({
    queryKey: photoKeys.timeline(timelineId),
    queryFn: () => listTimelinePhotosWithUrls(timelineId),
    enabled: Boolean(timelineId),
    staleTime: 50 * 60 * 1000,
    refetchInterval: 50 * 60 * 1000,
  });
}

export function useUploadPhotos(timelineId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (items: UploadItem[]) => {
      if (!user) throw new Error('You must be signed in to upload photos.');
      const results: Photo[] = [];
      // Sequential keeps memory/network bounded and preserves a simple failure point.
      for (const item of items) {
        results.push(
          await uploadExtractedPhoto(item.photo, {
            userId: user.id,
            timelineId,
            localDate: item.localDate,
          }),
        );
      }
      return results;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: photoKeys.timeline(timelineId) });
    },
  });
}
