import { Pressable, Text, View } from 'react-native';

import { useStyles } from '@/shared/hooks';

import { createMonthGridStyles } from './monthGrid.styles';

/** Props of {@link MonthHeader}. */
export type MonthHeaderProps = {
  title?: string;
  previousLabel: string;
  nextLabel: string;
  onPrevious: () => void;
  onNext: () => void;
};

/**
 * Previous/next month buttons around the month title, shared by `Calendar`,
 * `DateRangePicker` and the `DatePicker` panel. The title is a polite live
 * region, so screen readers announce the new month after navigating.
 *
 * @returns The header row.
 */
export function MonthHeader({
  title,
  previousLabel,
  nextLabel,
  onPrevious,
  onNext,
}: MonthHeaderProps) {
  const styles = useStyles(createMonthGridStyles);
  const nav = (label: string, glyph: string, onPress: () => void) => (
    <Pressable
      role="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.nav, pressed && styles.navPressed]}>
      <Text style={styles.navText}>{glyph}</Text>
    </Pressable>
  );

  return (
    <View style={styles.header}>
      {nav(previousLabel, '‹', onPrevious)}
      <Text
        role="heading"
        accessibilityLiveRegion="polite"
        aria-live="polite"
        style={styles.title}>
        {title ?? ''}
      </Text>
      {nav(nextLabel, '›', onNext)}
    </View>
  );
}
