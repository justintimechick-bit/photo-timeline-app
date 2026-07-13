import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme/tokens';
import { PhotoThumb } from './PhotoThumb';

// The mat border width around each photo. Callers size their layout slots as
// (photo size + PRINT_MAT * 2).
export const PRINT_MAT = 4;

/** Deterministic 32-bit hash so per-photo tilt/scatter stay stable across re-renders. */
export function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic tilt in [-spread, spread] degrees for a photo id. */
export function tiltForId(id: string, spread = 3): number {
  const steps = Math.round(spread * 200);
  return (hashId(id) % (steps + 1)) / 100 - spread;
}

type PhotoPrintProps = {
  uri: string | null;
  /** Inner photo size; the mat adds PRINT_MAT on every edge. */
  size: number;
  tilt?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
};

// A photo as a "kept print": a paperRaised mat + soft warm shadow, optionally tilted.
// Shared by the timeline's loose cluster and the day grid so both read as one material.
export function PhotoPrint({ uri, size, tilt = 0, onPress, accessibilityLabel }: PhotoPrintProps) {
  return (
    <View style={[styles.print, tilt ? { transform: [{ rotate: `${tilt}deg` }] } : null]}>
      <PhotoThumb uri={uri} size={size} onPress={onPress} accessibilityLabel={accessibilityLabel} />
    </View>
  );
}

const styles = StyleSheet.create({
  print: {
    backgroundColor: colors.paperRaised,
    padding: PRINT_MAT,
    borderRadius: 6,
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 3,
  },
});
