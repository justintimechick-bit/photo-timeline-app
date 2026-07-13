import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { parseExifDateTime } from './date';
import type { ExtractedPhoto, UploadBody } from './metadata';

// Convert an EXIF GPS coordinate to signed decimal degrees. Platforms return either a
// decimal number or a [deg, min, sec] array; the ref ('N'/'S'/'E'/'W') sets the sign.
function toSignedDegrees(value: unknown, ref: unknown): number | null {
  let decimal: number | null = null;
  if (typeof value === 'number') {
    decimal = value;
  } else if (Array.isArray(value) && value.length >= 3) {
    const [d, m, s] = value.map(Number);
    if (![d, m, s].some(Number.isNaN)) decimal = d + m / 60 + s / 3600;
  }
  if (decimal === null || Number.isNaN(decimal)) return null;

  const r = typeof ref === 'string' ? ref.trim().toUpperCase() : '';
  if (r === 'S' || r === 'W') return -Math.abs(decimal);
  if (r === 'N' || r === 'E') return Math.abs(decimal);
  return decimal; // no ref recorded — keep whatever sign the value already had
}

export async function pickAndExtract(): Promise<ExtractedPhoto[]> {
  // Request permission before opening so iOS doesn't show a mid-flow dialog.
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Photo library permission is required to add photos.');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    exif: true,
    quality: 1,
    allowsMultipleSelection: true,
  });
  if (result.canceled) return [];

  const out: ExtractedPhoto[] = [];
  for (const asset of result.assets) {
    const exif: Record<string, any> = asset.exif ?? {};

    // 1) Metadata from the original asset's EXIF (before conversion).
    const takenAt = parseExifDateTime(exif.DateTimeOriginal ?? exif.DateTime);
    const latitude = toSignedDegrees(exif.GPSLatitude, exif.GPSLatitudeRef);
    const longitude = toSignedDegrees(exif.GPSLongitude, exif.GPSLongitudeRef);

    try {
      // 2) Normalize to JPEG for upload. Native decoders transcode HEIC here, so we never
      //    upload a HEIC the browser couldn't render.
      const context = ImageManipulator.manipulate(asset.uri);
      const rendered = await context.renderAsync();
      const jpeg = await rendered.saveAsync({ compress: 0.9, format: SaveFormat.JPEG });

      out.push({
        localUri: jpeg.uri,
        takenAt,
        takenAtSource: takenAt ? 'exif' : 'unknown',
        latitude,
        longitude,
        width: jpeg.width ?? asset.width ?? null,
        height: jpeg.height ?? asset.height ?? null,
        originalFilename: asset.fileName ?? null,
        mimeType: 'image/jpeg',
      });
    } catch {
      // Skip an asset that fails to transcode (corrupt/unsupported) rather than aborting
      // the whole batch — mirrors the per-file resilience of the web variant.
    }
  }

  return out;
}

export async function getUploadBody(photo: ExtractedPhoto): Promise<UploadBody> {
  if (!photo.localUri) throw new Error('Missing local file to upload.');
  const bytes = await new File(photo.localUri).arrayBuffer();
  return { body: bytes, contentType: photo.mimeType || 'image/jpeg' };
}
