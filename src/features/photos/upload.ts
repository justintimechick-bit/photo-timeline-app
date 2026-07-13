import { insertPhotoRow, removePhotoObject, uploadPhotoObject, type Photo } from './api';
import { getUploadBody, type ExtractedPhoto } from './metadata';

export type UploadItem = {
  photo: ExtractedPhoto;
  /** 'YYYY-MM-DD' — from EXIF for dated photos, or user-entered for date-less ones. */
  localDate: string;
};

/**
 * Orchestrates a single photo: resolve the upload body (platform-specific) -> upload the
 * object to Storage -> insert the DB row. If the row insert fails after upload, the
 * orphaned object is removed best-effort.
 */
export async function uploadExtractedPhoto(
  photo: ExtractedPhoto,
  opts: { userId: string; timelineId: string; localDate: string },
): Promise<Photo> {
  const { body, contentType } = await getUploadBody(photo);
  const fileSize = body instanceof ArrayBuffer ? body.byteLength : (body as Blob).size;

  const path = await uploadPhotoObject({
    userId: opts.userId,
    timelineId: opts.timelineId,
    body,
    contentType,
  });

  try {
    return await insertPhotoRow({
      timeline_id: opts.timelineId,
      user_id: opts.userId,
      storage_path: path,
      original_filename: photo.originalFilename,
      // taken_at is timezone-naive best-effort (see date.ts); local_date drives grouping.
      taken_at: photo.takenAt ? photo.takenAt.toISOString() : null,
      // No EXIF date means local_date was supplied via the manual-date prompt.
      taken_at_source: photo.takenAt ? photo.takenAtSource : 'manual',
      local_date: opts.localDate,
      latitude: photo.latitude,
      longitude: photo.longitude,
      place_label: null, // reverse geocoding is deferred
      width: photo.width,
      height: photo.height,
      file_size: fileSize,
      mime_type: contentType,
    });
  } catch (error) {
    await removePhotoObject(path).catch(() => {});
    throw error;
  }
}
