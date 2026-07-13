import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { formatDayStamp, formatWeekday } from '@/features/photos/date';
import type { DayGroup } from '@/features/photos/useDayPhotos';
import { colors } from '@/theme/tokens';
import { typography } from '@/theme/typography';
import { LocationBadge } from './LocationBadge';
import { hashId, PhotoPrint, PRINT_MAT, tiltForId } from './PhotoPrint';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Spine geometry. The rail lives inside each row's left column and spans the full row
// height (frame + the gap below it), so stacked rows read as one continuous line with a
// film "bead" at each day.
const RAIL_COL = 40;
const RAIL_W = 2;
const BEAD = 14;
const GAP = 22; // vertical space between day frames — the rail runs through it
const MAX_CONTENT = 760; // matches TimelineSpine's centered column on wide screens

// Loose photo cluster.
const THUMB = 60;
const OVERLAP = 10;
const MAX_PREVIEW = 6;

type DayRowProps = {
  day: DayGroup;
  description?: string | null;
  onOpen: () => void;
  index?: number;
  shouldAnimate?: boolean;
};

// One day as a "frame" hanging off the spine. Web: hovering lifts the frame and reveals
// the photo cluster (+ expands the description); native: the cluster is always shown and a
// tap gives a brief press-in. Pressing opens the day everywhere — behavior matches the
// original DayRow, only the treatment is new.
export function DayRow({ day, description, onOpen, index = 0, shouldAnimate = false }: DayRowProps) {
  const isWeb = Platform.OS === 'web';
  const reduced = useReducedMotion();
  const motion = reduced ? 0 : 1;

  const [hovered, setHovered] = useState(false);
  const showPreview = isWeb ? hovered : true;

  const hover = useSharedValue(0);
  const press = useSharedValue(0);
  const enter = useSharedValue(shouldAnimate && !reduced ? 0 : 1);

  // One-time mount stagger. Runs once; rows mounted later (scrolled in after the initial
  // window, when shouldAnimate is already false) start visible instead of re-animating.
  useEffect(() => {
    if (shouldAnimate && !reduced) {
      enter.value = withDelay(Math.min(index, 10) * 60, withTiming(1, { duration: 420 }));
    } else {
      enter.value = 1;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enterStyle = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [{ translateY: (1 - enter.value) * 10 * motion }],
  }));

  const liftStyle = useAnimatedStyle(() => {
    const l = hover.value;
    const p = press.value;
    return {
      transform: [
        { translateY: (-6 * l + 1.5 * p) * motion },
        { scale: 1 + (0.02 * l - 0.015 * p) * motion },
      ],
      shadowOpacity: 0.06 + 0.16 * l,
      shadowRadius: 8 + 10 * l,
      elevation: 2 + 7 * l,
    };
  });

  function onHoverIn() {
    setHovered(true);
    hover.value = withTiming(1, { duration: 160 });
  }
  function onHoverOut() {
    setHovered(false);
    hover.value = withTiming(0, { duration: 200 });
  }

  // How many prints fit on one line in the current frame width (mobile: a few; desktop: more).
  const { width } = useWindowDimensions();
  const colWidth = Math.min(width, MAX_CONTENT) - 40 /* outer px */ - RAIL_COL - 28 /* frame px */;
  const printW = THUMB + PRINT_MAT * 2;
  const step = printW - OVERLAP;
  const fit = Math.max(1, Math.floor((colWidth - printW) / step) + 1);

  const total = day.photos.length;
  let previewCount = Math.min(total, fit, MAX_PREVIEW);
  let extra = total - previewCount;
  if (extra > 0) {
    // Reserve the last slot for the "+N" chip.
    previewCount = Math.max(1, Math.min(fit, MAX_PREVIEW) - 1);
    extra = total - previewCount;
  }
  const preview = day.photos.slice(0, previewCount);

  return (
    <Animated.View style={[styles.rowOuter, enterStyle]}>
      <View style={styles.row}>
        <View style={styles.railCol}>
          <View style={styles.railLine} />
          <View style={styles.bead} />
        </View>

        <AnimatedPressable
          onPress={onOpen}
          onHoverIn={onHoverIn}
          onHoverOut={onHoverOut}
          onPressIn={() => {
            press.value = withTiming(1, { duration: 90 });
          }}
          onPressOut={() => {
            press.value = withTiming(0, { duration: 140 });
          }}
          accessibilityRole="button"
          accessibilityLabel={`Open ${formatDayStamp(day.date)}, ${total} ${total === 1 ? 'photo' : 'photos'}`}
          style={[styles.frame, liftStyle]}
        >
          <Text style={[typography.caption, styles.kicker]}>
            {formatWeekday(day.date).toUpperCase()}
          </Text>

          <Text style={typography.dateStamp}>{formatDayStamp(day.date)}</Text>

          <View style={styles.metaRow}>
            <Text style={typography.caption}>
              {total} {total === 1 ? 'photo' : 'photos'}
            </Text>
            {day.coords ? (
              <LocationBadge latitude={day.coords.latitude} longitude={day.coords.longitude} />
            ) : null}
          </View>

          {description ? (
            <Text style={typography.body} numberOfLines={isWeb && hovered ? undefined : 2}>
              {description}
            </Text>
          ) : null}

          {showPreview ? (
            <View style={styles.cluster}>
              {preview.map((p, i) => {
                const dy = ((hashId(p.id) >> 5) % 7) - 3; // -3..3 px scatter, stable per photo
                return (
                  <View
                    key={p.id}
                    style={{ marginLeft: i === 0 ? 0 : -OVERLAP, marginTop: dy, zIndex: i }}
                  >
                    <PhotoPrint uri={p.signedUrl} size={THUMB} tilt={tiltForId(p.id, 3)} />
                  </View>
                );
              })}
              {extra > 0 ? (
                <View style={styles.moreChip}>
                  <Text style={typography.captionStrong}>+{extra}</Text>
                </View>
              ) : null}
            </View>
          ) : (
            <Text style={[typography.caption, styles.hoverHint]}>Hover to preview this day</Text>
          )}
        </AnimatedPressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  rowOuter: { paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'stretch' },
  railCol: { width: RAIL_COL },
  railLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: (RAIL_COL - RAIL_W) / 2,
    width: RAIL_W,
    backgroundColor: colors.umber,
  },
  bead: {
    position: 'absolute',
    top: 20,
    left: (RAIL_COL - BEAD) / 2,
    width: BEAD,
    height: BEAD,
    borderRadius: BEAD / 2,
    backgroundColor: colors.film,
    borderWidth: 2,
    borderColor: colors.paper,
  },
  frame: {
    flex: 1,
    alignSelf: 'flex-start',
    marginBottom: GAP,
    backgroundColor: colors.paperRaised,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.hairline,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 6,
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 4 },
  },
  kicker: { letterSpacing: 2 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cluster: { flexDirection: 'row', alignItems: 'flex-start', paddingTop: 6, overflow: 'visible' },
  moreChip: {
    width: THUMB + PRINT_MAT * 2,
    height: THUMB + PRINT_MAT * 2,
    marginLeft: -OVERLAP,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    backgroundColor: colors.hairline,
  },
  hoverHint: { paddingTop: 4 },
});
