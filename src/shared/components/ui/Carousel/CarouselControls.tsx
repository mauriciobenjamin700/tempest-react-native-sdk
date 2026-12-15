import { Pressable, Text, View } from 'react-native';

import { useStyles } from '@/shared/hooks';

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
      {Array.from({ length: count }, (_, index) => (
        <Pressable
          key={index}
          role="tab"
          accessibilityLabel={formatMessage(goToLabel, { index: index + 1 })}
          accessibilityState={{ selected: index === current }}
          onPress={() => onSelect(index)}
          style={styles.dotHit}>
          <View style={[styles.dot, index === current && styles.dotActive]} />
        </Pressable>
      ))}
    </View>
  );
}
