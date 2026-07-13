import type { ExpoConfig } from 'expo/config';

// Static Expo config expressed in TypeScript (replaces app.json).
// Permission strings for expo-image-picker live here so iOS/Android builds
// surface a clear reason when the media-library prompt appears (used in Phase 4).
const config: ExpoConfig = {
  name: 'photo-timeline',
  slug: 'photo-timeline',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'phototimeline',
  userInterfaceStyle: 'automatic',
  ios: {
    icon: './assets/expo.icon',
    supportsTablet: true,
  },
  android: {
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#208AEF',
        image: './assets/images/splash-icon.png',
        imageWidth: 76,
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission:
          'Photo Timeline needs access to your photos so you can add them to a timeline.',
        cameraPermission:
          'Photo Timeline needs camera access so you can capture photos for a timeline.',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default config;
