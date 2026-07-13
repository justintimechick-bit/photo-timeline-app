// Shared contract for the photo pick + metadata-extraction pipeline.
//
// This file is the TypeScript-facing module AND the runtime fallback. Metro resolves
// platform variants automatically: `metadata.web.ts` on web, `metadata.native.ts` on
// iOS/Android. Consumers import from '@/features/photos/metadata' and get the right impl
// per platform, while TypeScript reads the types + signatures from this file.
//
// HEIC ordering (see spec Section 8): metadata is ALWAYS read from the original bytes
// BEFORE converting to JPEG, because HEIC->JPEG conversion discards EXIF.

export type ExtractedPhoto = {
  /** Web: a JPEG (or already-web-safe) Blob to render + upload. */
  displayBlob?: Blob;
  /** Native: a local JPEG file URI to upload. */
  localUri?: string;
  /** EXIF DateTimeOriginal as a local Date, or null when absent. */
  takenAt: Date | null;
  takenAtSource: 'exif' | 'file' | 'unknown';
  /** Signed decimal degrees, or null when GPS is absent. */
  latitude: number | null;
  longitude: number | null;
  width: number | null;
  height: number | null;
  originalFilename: string | null;
  mimeType: string;
};

/** The resolved upload body + its content type (Blob on web, ArrayBuffer on native). */
export type UploadBody = { body: Blob | ArrayBuffer; contentType: string };

// --- Fallbacks (never run: web + native variants cover every platform) ---

export async function pickAndExtract(): Promise<ExtractedPhoto[]> {
  throw new Error('pickAndExtract is not implemented for this platform');
}

export async function getUploadBody(_photo: ExtractedPhoto): Promise<UploadBody> {
  throw new Error('getUploadBody is not implemented for this platform');
}
