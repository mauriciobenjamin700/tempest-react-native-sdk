import { Pressable, Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { capitalizeFirst } from './calendarNames';
import { createMonthGridStyles } from './monthGrid.styles';
import { useAnnounceOnIos } from './useAnnounceOnIos';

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
 * `DateRangePicker` and the `DatePicker` panel. When `title` is present, it
 * is rendered as a polite live-region `heading` and announced via
 * `AccessibilityInfo.announceForAccessibility` on iOS when the month changes.
 * Without `title`, a hidden spacer keeps the buttons aligned.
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
  const displayTitle = title ? capitalizeFirst(title) : undefined;
  useAnnounceOnIos(displayTitle);

  const nav = (label: string, glyph: string, onPress: () => void) => (
    <Pressable
      role="button"
      hitSlop={4}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.nav, pressed && styles.navPressed]}>
      <Text style={styles.navText}>{glyph}</Text>
    </Pressable>
  );

  return (
    <View style={styles.header}>
      {nav(previousLabel, '‹', onPrevious)}
      {displayTitle ? (
        <Text
          role="heading"
          accessibilityLiveRegion="polite"
          aria-live="polite"
          style={styles.title}>
          {displayTitle}
        </Text>
      ) : (
        <View aria-hidden style={styles.titleSpacer} />
      )}
      {nav(nextLabel, '›', onNext)}
    </View>
  );
}
