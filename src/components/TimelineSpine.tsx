import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';
import { FlatList } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import type { DayGroup } from '@/features/photos/useDayPhotos';
import { DayRow } from './DayRow';

type TimelineSpineProps = {
  days: DayGroup[];
  descriptionByDate: Record<string, string | null>;
  onOpenDay: (date: string) => void;
  ListHeaderComponent?: ReactElement | null;
  ListEmptyComponent?: ReactElement | null;
};

// How long the on-mount stagger stays "armed". After this, rows scrolled into view mount
// without animating, so scrolling never re-triggers the entrance.
const STAGGER_WINDOW_MS = 1600;

// The album spine: a scrollable strip of day frames hanging off a continuous vertical line
// (drawn per-row by DayRow). Owns list layout + the one-time entrance stagger; it takes
// already-fetched data as props so the screen's data code stays out of the visual layer.
export function TimelineSpine({
  days,
  descriptionByDate,
  onOpenDay,
  ListHeaderComponent,
  ListEmptyComponent,
}: TimelineSpineProps) {
  const reduced = useReducedMotion();
  const [staggerActive, setStaggerActive] = useState(!reduced);
  const started = useRef(false);

  useEffect(() => {
    // Start the window when the first day frames appear (photos load after mount), not at
    // component mount, so the initial batch actually gets the staggered entrance.
    if (!started.current && days.length > 0 && !reduced) {
      started.current = true;
      const timer = setTimeout(() => setStaggerActive(false), STAGGER_WINDOW_MS);
      return () => clearTimeout(timer);
    }
  }, [days.length, reduced]);

  return (
    <FlatList
      data={days}
      keyExtractor={(d) => d.date}
      ListHeaderComponent={ListHeaderComponent}
      ListEmptyComponent={ListEmptyComponent}
      contentContainerStyle={{
        width: '100%',
        maxWidth: 760,
        alignSelf: 'center',
        paddingBottom: 48,
      }}
      showsVerticalScrollIndicator={false}
      renderItem={({ item, index }) => (
        <DayRow
          day={item}
          description={descriptionByDate[item.date]}
          onOpen={() => onOpenDay(item.date)}
          index={index}
          shouldAnimate={staggerActive}
        />
      )}
    />
  );
}
