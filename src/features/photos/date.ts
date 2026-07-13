// Date helpers for the photo pipeline.
//
// TIMEZONE SIMPLIFICATION (Milestone 1, see spec Section 9): EXIF capture times are
// timezone-naive ("YYYY:MM:DD HH:MM:SS"). We deliberately do NOT convert between zones —
// we treat the recorded components as-is so a photo groups under the calendar date the
// camera recorded. A later milestone can refine this using OffsetTimeOriginal.

/** Format a Date as a local 'YYYY-MM-DD' string (uses local calendar components). */
export function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayLocalDateString(): string {
  return toLocalDateString(new Date());
}

/**
 * Parse an EXIF DateTimeOriginal ("YYYY:MM:DD HH:MM:SS", optionally with a 'T' separator)
 * into a Date built from LOCAL components. Returns null for missing/malformed input.
 */
export function parseExifDateTime(value: unknown): Date | null {
  if (typeof value !== 'string') return null;
  const m = value.match(/^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const h = Number(m[4]);
  const mi = Number(m[5]);
  const s = Number(m[6]);
  // Reject the empty-EXIF sentinel ("0000:00:00 00:00:00") and any zero month/day.
  if (mo === 0 || d === 0) return null;
  const date = new Date(y, mo - 1, d, h, mi, s);
  // The numeric Date constructor silently normalizes out-of-range components (month 13,
  // Feb 30, hour 25, year 0 -> 1900, ...) instead of producing NaN, so round-trip every
  // field; a mismatch means the EXIF date was garbage and the photo is treated as undated.
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== mo - 1 ||
    date.getDate() !== d ||
    date.getHours() !== h ||
    date.getMinutes() !== mi ||
    date.getSeconds() !== s
  ) {
    return null;
  }
  return date;
}

/** Human-friendly label for a 'YYYY-MM-DD' day, e.g. "Thu, Sep 25, 2025". */
export function formatDayLabel(localDate: string): string {
  const [y, m, d] = localDate.split('-').map(Number);
  if (!y || !m || !d) return localDate;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Long-form date for the serif "stamp" on a day frame, e.g. "September 25, 2025".
 * Presentation only — a focal album caption, not a chart axis.
 */
export function formatDayStamp(localDate: string): string {
  const [y, m, d] = localDate.split('-').map(Number);
  if (!y || !m || !d) return localDate;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/** Full weekday for a day frame's kicker, e.g. "Thursday". Presentation only. */
export function formatWeekday(localDate: string): string {
  const [y, m, d] = localDate.split('-').map(Number);
  if (!y || !m || !d) return '';
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'long' });
}

/**
 * Clock time from a stored capture timestamp, e.g. "2:43 PM", or null if absent/unparseable.
 * Reads the recorded HH:MM directly (times are stored timezone-naive — see the header note),
 * so it never shifts the value through a Date/zone conversion.
 */
export function formatClockTime(value: string | null | undefined): string | null {
  if (!value) return null;
  const m = value.match(/[T ](\d{2}):(\d{2})/) ?? value.match(/^(\d{2}):(\d{2})/);
  if (!m) return null;
  let h = Number(m[1]);
  const minute = m[2];
  const meridiem = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${minute} ${meridiem}`;
}

/** True if a 'YYYY-MM-DD' string is a real calendar date. */
export function isValidLocalDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return (
    date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d
  );
}
