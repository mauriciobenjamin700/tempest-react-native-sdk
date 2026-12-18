import { Pressable, Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { formatMessage } from '../internal/messages';
import { createStyles } from './styles.module';

/** Props of {@link CarouselArrows}. */
export type CarouselArrowsProps = {
  previousLabel: string;
  nextLabel: string;
  prevDisabled: boolean;
  nextDisabled: boolean;
  onPrev: () => void;
  onNext: () => void;
};

/**
 * Previous/next buttons laid over the `Carousel` viewport.
 *
 * @returns The two arrow buttons.
 */
export function CarouselArrows({
  previousLabel,
  nextLabel,
  prevDisabled,
  nextDisabled,
  onPrev,
  onNext,
}: CarouselArrowsProps) {
  const styles = useStyles(createStyles);
  const arrows = [
    {
      key: 'prev',
      label: previousLabel,
      glyph: '‹',
      disabled: prevDisabled,
      onPress: onPrev,
    },
    {
      key: 'next',
      label: nextLabel,
      glyph: '›',
      disabled: nextDisabled,
      onPress: onNext,
    },
  ] as const;

  return arrows.map((arrow) => (
    <Pressable
      key={arrow.key}
      role="button"
      hitSlop={4}
      accessibilityLabel={arrow.label}
      accessibilityState={{ disabled: arrow.disabled }}
      disabled={arrow.disabled}
      onPress={arrow.onPress}
      style={[styles.arrow, styles[arrow.key], arrow.disabled && styles.arrowDisabled]}>
      <Text style={styles.arrowText}>{arrow.glyph}</Text>
    </Pressable>
  ));
}

/** Props of {@link CarouselDots}. */
export type CarouselDotsProps = {
  count: number;
  current: number;
  label: string;
  goToLabel: string;
  onSelect: (index: number) => void;
};

/**
 * Dot indicators of the `Carousel`, a `tablist` whose selected tab is the
 * visible slide; pressing a dot jumps to it.
 *
 * @returns The dot row.
 */
export function CarouselDots({
  count,
  current,
  label,
  goToLabel,
  onSelect,
}: CarouselDotsProps) {
  const styles = useStyles(createStyles);

  return (
    <View role="tablist" accessibilityLabel={label} style={styles.dots}>
      {Array.from({ length: count }, (_, index) => {
        const selected = index === current;
        return (
          <Pressable
            key={index}
            role="tab"
            hitSlop={{ top: 10, bottom: 10 }}
            aria-selected={selected}
            accessibilityLabel={formatMessage(goToLabel, { index: index + 1 })}
            accessibilityState={{ selected }}
            onPress={() => onSelect(index)}
            style={styles.dotHit}>
            <View style={[styles.dot, selected && styles.dotActive]} />
          </Pressable>
        );
      })}
    </View>
  );
}
