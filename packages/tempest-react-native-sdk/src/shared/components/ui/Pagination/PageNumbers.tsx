import { useEffect, useRef } from 'react';
import { ScrollView, type ScrollViewInstance, Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import type { PageEntry } from './buildRange';
import { PageButton } from './PageButton';
import { createStyles } from './styles.module';

/** Props of {@link PageNumbers}. */
export type PageNumbersProps = {
  pages: PageEntry[];
  page: number;
  onPageChange: (page: number) => void;
  pageLabel: (page: number) => string;
  scrollable: boolean;
};

/**
 * Numbered page buttons. When `scrollable`, the row scrolls horizontally on
 * its own instead of widening the screen, and the current page is scrolled
 * into view whenever it changes — the native take on the web SDK
 * `scrollIntoView` effect of `compactOnMobile={false}`. Offsets only exist
 * after layout, so the first scroll happens from the current page's
 * `onLayout` (without animation), not from the effect.
 *
 * @returns The row of page buttons.
 */
export function PageNumbers({
  pages,
  page,
  onPageChange,
  pageLabel,
  scrollable,
}: PageNumbersProps) {
  const styles = useStyles(createStyles);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsets = useRef(new Map<number, number>());

  useEffect(() => {
    if (!scrollable) return;
    const x = offsets.current.get(page);
    if (x !== undefined)
      scrollRef.current?.scrollTo({ x: Math.max(0, x - 48), animated: true });
  }, [page, scrollable]);

  const storeOffset = (entry: number, x: number): void => {
    offsets.current.set(entry, x);
    if (entry === page)
      scrollRef.current?.scrollTo({ x: Math.max(0, x - 48), animated: false });
  };

  const row = pages.map((entry, index) =>
    entry === '...' ? (
      <Text key={`ellipsis-${index}`} aria-hidden style={styles.ellipsis}>
        …
      </Text>
    ) : (
      <PageButton
        key={entry}
        text={String(entry)}
        accessibilityLabel={pageLabel(entry)}
        active={entry === page}
        onPress={() => onPageChange(entry)}
        onLayoutX={scrollable ? (x) => storeOffset(entry, x) : undefined}
      />
    )
  );

  if (!scrollable) return <View style={styles.numbers}>{row}</View>;
  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.numbersScroll}
      contentContainerStyle={styles.numbers}>
      {row}
    </ScrollView>
  );
}
