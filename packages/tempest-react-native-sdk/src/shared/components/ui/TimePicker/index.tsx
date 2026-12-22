import { type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { TIME_PICKER_MESSAGES } from '../../../../services/i18n/messages/timePicker';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { ErrorText } from '../ErrorText';
import { Label } from '../Label';
import { createStyles } from './styles.module';
import { minuteCells, pad2, parseTime, type Period, to12Hour, to24Hour } from './time';
import { TimeColumn } from './TimeColumn';

/**
 * Props of {@link TimePicker}. Mirrors the web SDK `TimePickerProps`.
 *
 * Platform divergences: `className` becomes `style`; columns are `radiogroup`s
 * (no `listbox` role in React Native). The extra `locale` prop picks the
 * column labels (`tempest.timePicker.*`); `required` and `error` are native
 * additions shared with `Select` and the other fields. This is the pure-JS
 * picker; the OS wheel/clock pickers live under the `ios`/`android` entries.
 */
export type TimePickerProps = {
  /** Selected time as a 24h `"HH:MM"` string (e.g. `"14:30"`). May be `""` for none. */
  value: string;
  /** Fired with the new 24h `"HH:MM"` string whenever a cell is picked. */
  onChange: (value: string) => void;
  /** Granularity of the minute column. Default `5`. */
  minuteStep?: number;
  /** When true, show a 1–12 hour column plus an AM/PM column (still emits 24h). */
  use12Hours?: boolean;
  label?: string;
  helperText?: string;
  /** Error under the columns: replaces `helperText` and tints the label. */
  error?: string;
  /** Appends the required asterisk to the label. */
  required?: boolean;
  disabled?: boolean;
  /** Language of the column labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  style?: StyleProp<ViewStyle>;
};

const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1);
const HOURS_24 = Array.from({ length: 24 }, (_, i) => i);

/**
 * Inline, dependency-free time picker with spinner columns (hours, minutes,
 * and AM/PM when `use12Hours`). Always emits a 24h `"HH:MM"` string.
 *
 * @example
 * <TimePicker label="Horário" value={time} onChange={setTime} minuteStep={15} />
 */
export function TimePicker({
  value,
  onChange,
  minuteStep = 5,
  use12Hours = false,
  label,
  helperText,
  error,
  required = false,
  disabled = false,
  locale,
  style,
}: TimePickerProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(TIME_PICKER_MESSAGES, locale);
  const { hour24, minute } = parseTime(value);
  const period: Period = hour24 !== null && hour24 >= 12 ? 'PM' : 'AM';
  const hourDisplay = hour24 === null ? null : use12Hours ? to12Hour(hour24) : hour24;

  const hint = error ?? helperText;
  const emit = (nextHour24: number, nextMinute: number): void => {
    if (!disabled) onChange(`${pad2(nextHour24)}:${pad2(nextMinute)}`);
  };

  return (
    <View style={[styles.wrapper, disabled && styles.disabled, style]}>
      {label ? (
        <Label required={required} tone={error ? 'error' : 'default'}>
          {label}
        </Label>
      ) : null}
      <View style={styles.columns}>
        <TimeColumn
          label={text.t('tempest.timePicker.hours')}
          hint={hint}
          cells={(use12Hours ? HOURS_12 : HOURS_24).map((cell) => ({
            value: cell,
            text: use12Hours ? String(cell) : pad2(cell),
          }))}
          selected={hourDisplay}
          disabled={disabled}
          onSelect={(cell) =>
            emit(use12Hours ? to24Hour(cell, period) : cell, minute ?? 0)
          }
        />
        <TimeColumn
          label={text.t('tempest.timePicker.minutes')}
          hint={hint}
          cells={minuteCells(minuteStep).map((cell) => ({
            value: cell,
            text: pad2(cell),
          }))}
          selected={minute}
          disabled={disabled}
          onSelect={(cell) => emit(hour24 ?? 0, cell)}
        />
        {use12Hours ? (
          <TimeColumn<Period>
            label={text.t('tempest.timePicker.period')}
            hint={hint}
            cells={[
              { value: 'AM', text: 'AM' },
              { value: 'PM', text: 'PM' },
            ]}
            selected={hourDisplay === null ? null : period}
            disabled={disabled}
            onSelect={(cell) => emit(to24Hour(hourDisplay ?? 12, cell), minute ?? 0)}
          />
        ) : null}
      </View>
      {error ? (
        <ErrorText>{error}</ErrorText>
      ) : helperText ? (
        <Text style={styles.helper}>{helperText}</Text>
      ) : null}
    </View>
  );
}
