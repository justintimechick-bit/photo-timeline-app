import exifr from 'exifr';
import { heicTo, isHeic } from 'heic-to';

import { parseExifDateTime } from './date';
import type { ExtractedPhoto, UploadBody } from './metadata';

// Pick files via a hidden <input type="file">. This is more reliable for HEIC on the web
// than the image picker, and must be invoked from a user gesture (a press handler).
function pickFiles(): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*,.heic,.heif';
    input.multiple = true;

    let settled = false;
    const cleanup = () => {
      input.removeEventListener('change', onChange);
      input.removeEventListener('cancel', onCancel);
      window.removeEventListener('focus', onFocus);
    };
    const finish = (files: File[]) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(files);
    };
    const onChange = () => finish(input.files ? Array.from(input.files) : []);
    const onCancel = () => finish([]);
    // Fallback for browsers/webviews that don't emit the 'cancel' event: when focus
    // returns after the dialog closes, give 'change' a moment to win, else resolve empty
    // so the caller never hangs on a dismissed dialog.
    const onFocus = () => {
      setTimeout(() => finish(input.files ? Array.from(input.files) : []), 500);
    };

    input.addEventListener('change', onChange);
    input.addEventListener('cancel', onCancel);
    window.addEventListener('focus', onFocus);
    input.click();
  });
}

type ExtractedExif = { takenAt: Date | null; latitude: number | null; longitude: number | null };

// Locate candidate TIFF headers (little-endian "II*\0" / big-endian "MM\0*") in a byte
// buffer. See extractExif for why HEIC needs this.
function findTiffOffsets(bytes: Uint8Array): number[] {
  const offsets: number[] = [];
  for (let i = 0; i + 4 <= bytes.length; i += 1) {
    const a = bytes[i];
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    const d = bytes[i + 3];
    if ((a === 0x49 && b === 0x49 && c === 0x2a && d === 0x00) ||
        (a === 0x4d && b === 0x4d && c === 0x00 && d === 0x2a)) {
      offsets.push(i);
    }
  }
  return offsets;
}

async function parseExifFrom(source: Uint8Array): Promise<ExtractedExif> {
  let takenAt: Date | null = null;
  let latitude: number | null = null;
  let longitude: number | null = null;
  try {
    // reviveValues:false -> DateTimeOriginal comes back as the raw "YYYY:MM:DD HH:MM:SS".
    const meta = await exifr.parse(source, { tiff: true, exif: true, gps: false, reviveValues: false });
    takenAt = parseExifDateTime(meta?.DateTimeOriginal ?? meta?.DateTime);
  } catch {
    // No/unreadable EXIF.
  }
  try {
    const gps = await exifr.gps(source); // exifr applies the N/S/E/W ref -> signed decimals
    if (gps && typeof gps.latitude === 'number' && typeof gps.longitude === 'number') {
      latitude = gps.latitude;
      longitude = gps.longitude;
    }
  } catch {
    // No GPS present.
  }
  return { takenAt, latitude, longitude };
}

// Extract EXIF from the ORIGINAL bytes.
//
// We parse the in-memory buffer (not the File) on purpose: exifr's chunked Blob reader can
// miss EXIF stored past its read window. For HEIC there's a further problem — exifr (7.x)
// throws "Malformed EXIF data" on the HEIF 'Exif' item wrapper (verified against real
// libheif output). It parses a bare TIFF block fine, so for HEIC we find the embedded TIFF
// header and hand exifr that slice. HEVC image data virtually never contains a valid TIFF
// header, and each candidate is validated by whether exifr finds real EXIF.
async function extractExif(bytes: Uint8Array, heic: boolean): Promise<ExtractedExif> {
  if (!heic) return parseExifFrom(bytes);
  for (const offset of findTiffOffsets(bytes)) {
    const result = await parseExifFrom(bytes.subarray(offset));
    if (result.takenAt || result.latitude !== null) return result;
  }
  return { takenAt: null, latitude: null, longitude: null };
}

export async function pickAndExtract(): Promise<ExtractedPhoto[]> {
  const files = await pickFiles();
  const out: ExtractedPhoto[] = [];

  for (const file of files) {
    // Read the whole file into memory once; both EXIF extraction and (for non-HEIC) exifr
    // work off this buffer.
    const bytes = new Uint8Array(await file.arrayBuffer());

    // Detect HEIC up front — it drives both the EXIF path and the conversion below.
    let heic = false;
    try {
      heic = await isHeic(file);
    } catch {
      // Detection failed — treat as non-HEIC and use the original bytes.
    }

    // 1) Metadata FIRST, from the original bytes (HEIC->JPEG conversion strips EXIF).
    const { takenAt, latitude, longitude } = await extractExif(bytes, heic);

    // 2) Convert HEIC -> JPEG for display + upload; otherwise use the original file. A
    //    confirmed HEIC we can't convert is unusable (browsers can't render it) -> skip it
    //    rather than upload HEIC bytes mislabeled as JPEG.
    let displayBlob: Blob = file;
    let mimeType = file.type || 'image/jpeg';
    if (heic) {
      try {
        displayBlob = await heicTo({ blob: file, type: 'image/jpeg', quality: 0.9 });
        mimeType = 'image/jpeg';
      } catch {
        continue;
      }
    }

    // 3) Dimensions from the final blob (reliable across formats). Best-effort.
    let width: number | null = null;
    let height: number | null = null;
    try {
      const bitmap = await createImageBitmap(displayBlob);
      width = bitmap.width;
      height = bitmap.height;
      bitmap.close?.();
    } catch {
      // createImageBitmap unavailable or failed — leave dimensions null.
    }

    out.push({
      displayBlob,
      takenAt,
      takenAtSource: takenAt ? 'exif' : 'unknown',
      latitude,
      longitude,
      width,
      height,
      originalFilename: file.name || null,
      mimeType,
    });
  }

  return out;
}

export async function getUploadBody(photo: ExtractedPhoto): Promise<UploadBody> {
  if (!photo.displayBlob) throw new Error('Missing image data to upload.');
  return { body: photo.displayBlob, contentType: photo.mimeType || 'image/jpeg' };
}
