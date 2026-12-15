import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useStyles } from '@/shared/hooks';

import { MonthHeader } from '../internal/MonthHeader';
import { parseIsoDate, toIsoMonth } from './dateValue';
import { createStyles } from './styles.module';

/** Props of {@link MonthPicker}. */
export type MonthPickerProps = {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  locale: string;
  previousYearLabel: string;
  nextYearLabel: string;
};

/**
 * Twelve-month grid with year navigation, the `month` mode of `DatePicker`
 * (the pure-JS stand-in for `<input type="month">`). Months outside
 * `[min, max]` (compared by `YYYY-MM`) are disabled.
 *
 * @returns The year header and month cells.
 */
export function MonthPicker({
  value,
  onChange,
  min,
  max,
  locale,
  previousYearLabel,
  nextYearLabel,
}: MonthPickerProps) {
  const styles = useStyles(createStyles);
  const selected = parseIsoDate(value);
  const [year, setYear] = useState(() => (selected ?? new Date()).getFullYear());
  const minKey = min?.slice(0, 7);
  const maxKey = max?.slice(0, 7);
  let formatter: Intl.DateTimeFormat | null = null;
  try {
    formatter = new Intl.DateTimeFormat(locale, { month: 'short' });
  } catch {
    formatter = null;
  }

  return (
    <View>
      <MonthHeader
        title={String(year)}
        previousLabel={previousYearLabel}
        nextLabel={nextYearLabel}
        onPrevious={() => setYear(year - 1)}
        onNext={() => setYear(year + 1)}
      />
      <View role="radiogroup" accessibilityLabel={String(year)} style={styles.months}>
        {Array.from({ length: 12 }, (_, month) => {
          const key = toIsoMonth(year, month);
          const disabled =
            (minKey !== undefined && key < minKey) ||
            (maxKey !== undefined && key > maxKey);
          const active =
            selected !== null &&
            selected.getFullYear() === year &&
            selected.getMonth() === month;
          const name = formatter
            ? formatter.format(new Date(year, month, 1))
            : String(month + 1);
          return (
            <Pressable
              key={month}
              role="radio"
              accessibilityLabel={`${name} ${year}`}
              accessibilityState={{ checked: active, disabled }}
              disabled={disabled}
              onPress={() => onChange(key)}
              style={[
                styles.monthCell,
                active && styles.monthCellActive,
                disabled && styles.monthCellDisabled,
              ]}>
              <Text style={[styles.monthText, active && styles.monthTextActive]}>
                {name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
