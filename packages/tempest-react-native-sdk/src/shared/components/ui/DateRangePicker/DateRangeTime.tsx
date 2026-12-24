import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { dateTimeFormat } from '../../../../services/utils/intl-cache';
import { useStyles } from '../../../hooks/useStyles';
import { Select } from '../Select';

import type { DateRangeText } from './dateRangeText';
import { createStyles } from './styles.module';

/** Props of {@link DateRangeTime}. */
export type DateRangeTimeProps = {
  /** Visible name of the bound ("Início" / "Start"). */
  label: string;
  /** Bound being edited; `null` disables both pickers. */
  date: Date | null;
  /** Resolved copy and locale. */
  text: DateRangeText;
  /** Called with a copy of `date` updated with the new hour or minute. */
  onChange: (date: Date) => void;
};

const HOURS: readonly number[] = Array.from({ length: 24 }, (_, hour) => hour);
const MINUTES: readonly number[] = Array.from({ length: 60 }, (_, minute) => minute);

/**
 * Hour and minute controls for one bound of a `DateRangePicker` with
 * `withTime`. Hour labels come from `Intl.DateTimeFormat` in the picker's
 * `locale` (`"13"` in `pt-BR`, `"1 PM"` in `en-US`).
 */
export function DateRangeTime({ label, date, text, onChange }: DateRangeTimeProps) {
  const styles = useStyles(createStyles);
  const disabled = date === null;

  const hourOptions = useMemo(() => {
    const formatter = dateTimeFormat(text.locale, { hour: 'numeric' });
    return HOURS.map((hour) => ({
      value: String(hour),
      label: formatter.format(new Date(2025, 0, 5, hour)),
    }));
  }, [text.locale]);

  const minuteOptions = useMemo(
    () =>
      MINUTES.map((minute) => ({
        value: String(minute),
        label: minute.toString().padStart(2, '0'),
      })),
    [],
  );

  const change = (part: 'hour' | 'minute') => (raw: string) => {
    if (!date) return;
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    const next = new Date(date);
    if (part === 'hour') next.setHours(value);
    else next.setMinutes(value);
    onChange(next);
  };

  return (
    <View style={styles.timeField} accessibilityLabel={label}>
      <Text style={styles.timeLabel}>{label}</Text>
      <View style={styles.timeControls}>
        <Select
          variant="chip"
          aria-label={`${label}: ${text.t('tempest.dateRange.hour')}`}
          placeholder="--"
          options={hourOptions}
          value={date ? String(date.getHours()) : undefined}
          disabled={disabled}
          onChange={change('hour')}
        />
        <Text style={styles.timeSeparator}>:</Text>
        <Select
          variant="chip"
          aria-label={`${label}: ${text.t('tempest.dateRange.minute')}`}
          placeholder="--"
          options={minuteOptions}
          value={date ? String(date.getMinutes()) : undefined}
          disabled={disabled}
          onChange={change('minute')}
        />
      </View>
    </View>
  );
}
