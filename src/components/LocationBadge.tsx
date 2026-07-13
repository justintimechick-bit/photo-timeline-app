import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/tokens';
import { typography } from '@/theme/typography';

type LocationBadgeProps = {
  latitude: number | null;
  longitude: number | null;
  placeLabel?: string | null;
};

// A day's location: sage is reserved for location/map elements, and coordinates are
// metadata, so they read in mono. Links out to Google Maps. Map rendering + reverse
// geocoding are deferred (see README).
export function LocationBadge({ latitude, longitude, placeLabel }: LocationBadgeProps) {
  if (latitude == null || longitude == null) return null;

  const label = placeLabel ?? `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
  const url = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;

  return (
    <Pressable
      onPress={() => {
        Linking.openURL(url).catch(() => {});
      }}
      accessibilityRole="link"
      accessibilityLabel={`Open location ${label} in Google Maps`}
      style={styles.badge}
    >
      <View style={styles.dot} />
      <Text style={[typography.caption, styles.label]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.sage,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.sage },
  label: { color: colors.sage },
});
