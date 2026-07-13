import { supabase } from '@/lib/supabase';

const BUCKET = 'photos';

export type Photo = {
  id: string;
  timeline_id: string;
  user_id: string;
  storage_path: string;
  original_filename: string | null;
  taken_at: string | null;
  taken_at_source: string;
  local_date: string; // 'YYYY-MM-DD'
  latitude: number | null;
  longitude: number | null;
  place_label: string | null;
  width: number | null;
  height: number | null;
  file_size: number | null;
  mime_type: string | null;
  created_at: string;
};

export type NewPhotoRow = Omit<Photo, 'id' | 'created_at'>;

function extFromMime(mime: string): string {
  // Derive the object extension from the content type so the storage key matches the
  // bytes (e.g. png/webp/gif stay accurate). Unknown/empty -> jpg.
  const sub = mime.startsWith('image/') ? mime.slice('image/'.length).split('+')[0].toLowerCase() : '';
  if (sub === '' || sub === 'jpeg') return 'jpg';
  return sub;
}

/** All photos in a timeline (RLS-scoped), newest day first then newest capture time. */
export async function listTimelinePhotos(timelineId: string): Promise<Photo[]> {
  const { data, error } = await supabase
    .from('photos')
    .select('*')
    .eq('timeline_id', timelineId)
    .order('local_date', { ascending: false })
    .order('taken_at', { ascending: false, nullsFirst: false });
  if (error) throw error;
  return data ?? [];
}

/**
 * Upload an image object to Storage under the user's prefix and return its path.
 * The leading `${userId}` segment is what the storage RLS policy checks. The object name
 * is a generated unique token (avoids needing a client-side UUID); the DB row keeps its
 * own id.
 */
export async function uploadPhotoObject(params: {
  userId: string;
  timelineId: string;
  body: Blob | ArrayBuffer;
  contentType: string;
}): Promise<string> {
  const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}.${extFromMime(
    params.contentType,
  )}`;
  const path = `${params.userId}/${params.timelineId}/${name}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, params.body, { contentType: params.contentType, upsert: false });
  if (error) throw error;
  return path;
}

/** Best-effort removal of a storage object (used to roll back a failed row insert). */
export async function removePhotoObject(path: string): Promise<void> {
  await supabase.storage.from(BUCKET).remove([path]);
}

export async function insertPhotoRow(row: NewPhotoRow): Promise<Photo> {
  const { data, error } = await supabase.from('photos').insert(row).select('*').single();
  if (error) throw error;
  return data;
}

/** Batch-create signed URLs for private objects; returns a path -> URL map. */
export async function createSignedUrls(
  paths: string[],
  expiresIn = 3600,
): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, expiresIn);
  if (error) throw error;
  const map: Record<string, string> = {};
  for (const item of data ?? []) {
    if (item.signedUrl && !item.error && item.path) map[item.path] = item.signedUrl;
  }
  return map;
}
