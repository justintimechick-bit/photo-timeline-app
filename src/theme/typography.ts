import type { TextStyle } from 'react-native';

import { colors, fonts } from './tokens';

/**
 * Reusable text-style presets. Import these instead of setting fontFamily/fontSize ad
 * hoc — the three type roles each have a fixed job in this design:
 *   - serif (Fraunces): dates & headings — a focal element, used at real size, not a
 *     label. Date stamps read as words ("March 14, 2025"), like a caption.
 *   - sans (Inter): body & UI text, buttons.
 *   - mono (IBM Plex Mono): timestamps, coordinates, EXIF-derived captions — meant to
 *     feel stamped on the back of a photo.
 *
 * Each preset names an exact weighted family (fonts.serifSemibold, …) rather than
 * relying on fontWeight, because RN can't select a weight from a static TTF.
 */
export const typography = {
  // Serif — dates & headings
  screenTitle: { fontFamily: fonts.serifBold, fontSize: 30, lineHeight: 36, color: colors.ink },
  dateStampLg: { fontFamily: fonts.serifSemibold, fontSize: 28, lineHeight: 34, color: colors.ink },
  dateStamp: { fontFamily: fonts.serifSemibold, fontSize: 20, lineHeight: 26, color: colors.ink },
  sectionTitle: { fontFamily: fonts.serifSemibold, fontSize: 18, lineHeight: 24, color: colors.ink },

  // Sans — body & UI
  body: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 22, color: colors.ink },
  bodyMuted: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 22, color: colors.umber },
  label: { fontFamily: fonts.sansMedium, fontSize: 14, lineHeight: 18, color: colors.ink },
  button: { fontFamily: fonts.sansSemibold, fontSize: 16, lineHeight: 20 },
  small: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 17, color: colors.umber },

  // Mono — metadata / captions ("stamped on the back of a photo")
  caption: { fontFamily: fonts.mono, fontSize: 12, lineHeight: 16, color: colors.umber },
  captionStrong: { fontFamily: fonts.monoMedium, fontSize: 12, lineHeight: 16, color: colors.ink },
} satisfies Record<string, TextStyle>;

export type TypePreset = keyof typeof typography;
