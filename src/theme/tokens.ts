/**
 * Design tokens — the single source of truth for color and font-family names in
 * TS/JSX. `tailwind.config.js` mirrors these same hex values so NativeWind utility
 * classes (bg-paper, text-ink, font-serif, …) resolve identically; keep the two in
 * sync when either changes.
 *
 * Mood: a kept photo album — warm, paper-toned, physical. Never cool gray.
 */

export const colors = {
  paper: '#EFE7D8', // app background
  paperRaised: '#F7F1E4', // surfaces sitting "on" the paper: cards, frames, inputs
  ink: '#3A2E27', // primary text
  umber: '#8C6E54', // secondary text, rules, the spine line itself
  film: '#B8543A', // the one accent — active states, CTAs, spine beads
  sage: '#5C7A6B', // second, rarer accent — location / map elements only
  hairline: '#D9CBB0', // dividers, borders

  // Derived warm neutrals — the brief forbids a cool gray palette, so anything the
  // 7-color table doesn't cover is derived from umber/hairline.
  placeholder: '#B39B80', // faded umber for input placeholder text
} as const;

export type ColorToken = keyof typeof colors;

/**
 * Loaded font-family names. These match the export identifiers from the
 * @expo-google-fonts packages exactly: expo-font registers them under the same names
 * on native and generates matching @font-face blocks on web, so one name works
 * cross-platform.
 *
 * Static font instances are a separate family per weight (there is no "pick weight
 * 600 from a regular TTF" on native), which is why each weight is named explicitly
 * here and consumed through typography.ts presets rather than fontWeight.
 */
export const fonts = {
  serif: 'Fraunces_400Regular',
  serifSemibold: 'Fraunces_600SemiBold',
  serifBold: 'Fraunces_700Bold',
  sans: 'Inter_400Regular',
  sansMedium: 'Inter_500Medium',
  sansSemibold: 'Inter_600SemiBold',
  sansBold: 'Inter_700Bold',
  mono: 'IBMPlexMono_400Regular',
  monoMedium: 'IBMPlexMono_500Medium',
} as const;

export type FontToken = keyof typeof fonts;
