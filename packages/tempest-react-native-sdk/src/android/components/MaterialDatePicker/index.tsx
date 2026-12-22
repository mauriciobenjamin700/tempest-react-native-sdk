import { DateTimePicker, Host } from '@expo/ui/jetpack-compose';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { ErrorText } from '../../../shared/components/ui/ErrorText';
import { Label } from '../../../shared/components/ui/Label';
import { ThemedText } from '../../../shared/components/ui/ThemedText';
import { useStyles } from '../../../shared/hooks/useStyles';
import { useTheme } from '../../../shared/hooks/useTheme';
import type { TempestLocale } from '../../../services/i18n/tempestLocale';

import { androidOnly } from '../../platform';
import { formatPickedDate, type MaterialDatePickerMode, toSelectableDates } from './dateValue';
import { PickerPlaceholder } from './PickerPlaceholder';
import { createStyles } from './styles.module';
import { usePickerSync } from './usePickerSync';

export type { MaterialDatePickerMode };

/**
 * Props of {@link MaterialDatePicker}. Mirrors the web SDK `DatePickerProps`
 * (`value`, `onChange`, `label`, `helperText`, `error`, `min`, `max`,
 * `mode`). Divergences: `mode` only supports `'date'` (`YYYY-MM-DD`) and
 * `'time'` (`HH:mm`) — Material 3 has no `datetime-local` or `month`
 * picker — and `wrapperClassName` becomes `style`. `is24Hour` and
 * `placeholder` (label of the empty-state button) and `locale` are Android
 * additions.
 */
export type MaterialDatePickerProps = {
  /** `YYYY-MM-DD` in `date` mode, `HH:mm` or `HH:mm:ss` in `time` mode (always emits `HH:mm`), or `''`. */
  value: string;
  /** Called with the picked value, in the same format as `value`. */
  onChange: (value: string) => void;
  label?: string;
  /** Helper text below the picker — replaced by `error` when set. */
  helperText?: string;
  error?: string;
  /** Lower bound `YYYY-MM-DD` (`date` mode). */
  min?: string;
  /** Upper bound `YYYY-MM-DD` (`date` mode). */
  max?: string;
  /** Picker mode. Default `'date'`. */
  mode?: MaterialDatePickerMode;
  /** 24-hour clock in `time` mode. Defaults to the device setting. */
  is24Hour?: boolean;
  /**
   * Label of the button shown while `value` is empty. Default
   * `tempest.materialDatePicker.selectDate` / `.selectTime`
   * (`'Selecionar data'` / `'Selecionar horário'`).
   */
  placeholder?: string;
  /** Language of the empty-state button. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  required?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

function MaterialDatePickerImpl({
  value,
  onChange,
  label,
  helperText,
  error,
  min,
  max,
  mode = 'date',
  is24Hour,
  placeholder,
  required = false,
  disabled = false,
  locale,
  style,
}: MaterialDatePickerProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const picker = usePickerSync(value, mode);

  return (
    <View
      style={[styles.wrapper, disabled && styles.disabled, style]}
      accessible={false}
      pointerEvents={disabled ? 'none' : 'auto'}>
      {label ? (
        <Label required={required} disabled={disabled} tone={error ? 'error' : 'muted'}>
          {label}
        </Label>
      ) : null}
      <View
        accessibilityLabel={label}
        accessibilityHint={error ?? helperText}
        accessibilityState={{ disabled }}>
        {picker.initialDate === null ? (
          <PickerPlaceholder
            mode={mode}
            min={min}
            max={max}
            label={placeholder}
            locale={locale}
            disabled={disabled}
            onChange={onChange}
          />
        ) : (
          <Host matchContents={{ vertical: true }} style={styles.host} colorScheme={theme.mode}>
            <DateTimePicker
              key={picker.key}
              initialDate={picker.initialDate}
              displayedComponents={mode === 'time' ? 'hourAndMinute' : 'date'}
              is24Hour={is24Hour}
              selectableDates={mode === 'date' ? toSelectableDates(min, max) : undefined}
              color={error ? theme.colors.danger : theme.colors.accent}
              onDateSelected={(date) => {
                const next = date ? formatPickedDate(date, mode) : null;
                if (next !== null && picker.accept(next, disabled)) {
                  onChange(next);
                }
              }}
            />
          </Host>
        )}
      </View>
      {error ? (
        <ErrorText>{error}</ErrorText>
      ) : helperText ? (
        <ThemedText type="caption" style={styles.helper}>
          {helperText}
        </ThemedText>
      ) : null}
    </View>
  );
}

/**
 * Inline Material 3 date or time picker (Jetpack Compose `DatePicker` /
 * `TimePicker` through `@expo/ui`), with the web SDK `DatePicker` API.
 *
 * Controlled by `value`: picking calls `onChange` and the Compose picker keeps
 * its own UI state (month page, input mode); any `value` that differs from
 * the last pick (a parent change, a reset, a rejected pick) remounts the
 * picker on it. The selection the native picker reports on mount is never
 * forwarded.
 *
 * Divergence from the web `DatePicker`: an empty `value` renders a
 * `placeholder` button instead of the picker, because the Compose picker
 * cannot show "no selection" (`@expo/ui` falls back to "now") and Material 3
 * does not report a tap on the day that is already selected, so today could
 * not be picked. Pressing it calls `onChange` with today (clamped into
 * `min`/`max`) or the current `HH:mm`, and the picker opens on that value.
 * A parent reset to `''` collapses it again. While `disabled`, a selection
 * made anyway (e.g. through a TalkBack action) is not forwarded and the
 * picker is remounted on `value`.
 *
 * The Compose host takes only its height from the content: the date pager
 * crashes when measured with an unbounded width, so width comes from layout.
 *
 * Android-only: throws in development on other platforms and renders `null`
 * in production. Needs `@expo/ui` (in Expo Go on Android, or a dev build).
 *
 * @example
 * <MaterialDatePicker label="Nascimento" value={date} onChange={setDate} max="2026-12-31" />
 */
export const MaterialDatePicker = androidOnly('MaterialDatePicker', MaterialDatePickerImpl);
