import { DateTimePicker, Host } from '@expo/ui/jetpack-compose';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { ErrorText, Label, ThemedText } from '@/shared/components/ui';
import { useStyles, useTheme } from '@/shared/hooks';

import { androidOnly } from '../../platform';
import { formatPickedDate, type MaterialDatePickerMode, toSelectableDates } from './dateValue';
import { createStyles } from './styles.module';
import { usePickerSync } from './usePickerSync';

export type { MaterialDatePickerMode };

/**
 * Props of {@link MaterialDatePicker}. Mirrors the web SDK `DatePickerProps`
 * (`value`, `onChange`, `label`, `helperText`, `error`, `min`, `max`,
 * `mode`). Divergences: `mode` only supports `'date'` (`YYYY-MM-DD`) and
 * `'time'` (`HH:mm`) — Material 3 has no `datetime-local` or `month`
 * picker — and `wrapperClassName` becomes `style`. `is24Hour` is an Android
 * addition.
 */
export type MaterialDatePickerProps = {
  /** `YYYY-MM-DD` in `date` mode, `HH:mm` in `time` mode, or `''`. */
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
  required = false,
  disabled = false,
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
        <Host matchContents>
          <DateTimePicker
            key={picker.key}
            initialDate={picker.initialDate}
            displayedComponents={mode === 'time' ? 'hourAndMinute' : 'date'}
            is24Hour={is24Hour}
            selectableDates={mode === 'date' ? toSelectableDates(min, max) : undefined}
            color={error ? theme.colors.danger : theme.colors.accent}
            onDateSelected={(date) => {
              if (!date || disabled) {
                return;
              }
              const next = formatPickedDate(date, mode);
              if (picker.accept(next)) {
                onChange(next);
              }
            }}
          />
        </Host>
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
 * picker on it. The selection the native picker reports on mount is not
 * forwarded, so an empty `value` stays `''` until the user picks, as in the
 * web `DatePicker`. Divergence: with an empty `value` the Compose picker still
 * highlights today, because `@expo/ui` falls back to "now".
 *
 * Android-only: throws in development on other platforms and renders `null`
 * in production. Needs `@expo/ui` (in Expo Go on Android, or a dev build).
 *
 * @example
 * <MaterialDatePicker label="Nascimento" value={date} onChange={setDate} max="2026-12-31" />
 */
export const MaterialDatePicker = androidOnly('MaterialDatePicker', MaterialDatePickerImpl);
