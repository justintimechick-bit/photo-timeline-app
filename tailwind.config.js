/** @type {import('tailwindcss').Config} */
// Content globs cover both the route tree (app/) and shared code (src/).
// colors + fontFamily mirror src/theme/tokens.ts — keep the two in sync when either
// changes (the config is plain JS, so it can't import the TS token module directly).
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        paper: '#EFE7D8',
        paperRaised: '#F7F1E4',
        ink: '#3A2E27',
        umber: '#8C6E54',
        film: '#B8543A',
        sage: '#5C7A6B',
        hairline: '#D9CBB0',
      },
      fontFamily: {
        // Overrides Tailwind's default sans/serif/mono. Weighted variants are separate
        // families because static TTFs don't respond to fontWeight on native.
        serif: ['Fraunces_400Regular'],
        'serif-semibold': ['Fraunces_600SemiBold'],
        'serif-bold': ['Fraunces_700Bold'],
        sans: ['Inter_400Regular'],
        'sans-medium': ['Inter_500Medium'],
        'sans-semibold': ['Inter_600SemiBold'],
        'sans-bold': ['Inter_700Bold'],
        mono: ['IBMPlexMono_400Regular'],
        'mono-medium': ['IBMPlexMono_500Medium'],
      },
    },
  },
  plugins: [],
};
