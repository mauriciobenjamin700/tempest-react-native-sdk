import { useState } from 'react';
import { Pressable, type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useStyles } from '@/shared/hooks';

import { DEFAULT_LOCALE, pickMessages } from '../internal/messages';
import { Label } from '../Label';
import { DatePickerDialog } from './DatePickerDialog';
import { type DatePickerMode, displayValue } from './dateValue';
import { DATE_PICKER_MESSAGES } from './messages';
import { createStyles } from './styles.module';

export type { DatePickerMode };

/**
 * Props of {@link DatePicker}. Mirrors the web SDK `DatePickerProps`: same
 * string `value`/`onChange` contract (`YYYY-MM-DD`, `YYYY-MM-DDTHH:MM`,
 * `HH:MM` or `YYYY-MM` by `mode`), `label`, `helperText`, `error`, `min`,
 * `max` and `mode`.
 *
 * Platform divergences: there is no `<input type="date">` on native, so the
 * field opens a modal with the SDK's own `Calendar`, month grid and/or
 * `TimePicker` (pure JS; the OS pickers live under the `ios`/`android`
 * entries). `wrapperClassName` becomes `wrapperStyle`; `min`/`max` bound the
 * date and month modes only. Extra props: `placeholder`, `disabled` (the
 * input attributes it mirrors) and `locale` (display format and labels,
 * default `'pt-BR'`).
 */
export type DatePickerProps = {
  /** Value in the format of `mode`, or `""`. */
  value: string;
  onChange: (value: string) => void;
  label?: string;
  helperText?: string;
  error?: string;
  /** Lower bound (`YYYY-MM-DD`, or `YYYY-MM` in `month` mode). */
  min?: string;
  /** Upper bound (`YYYY-MM-DD`, or `YYYY-MM` in `month` mode). */
  max?: string;
  /** Mode. `date` (default), `datetime-local`, `time`, or `month`. */
  mode?: DatePickerMode;
  placeholder?: string;
  disabled?: boolean;
  locale?: string;
  wrapperStyle?: StyleProp<ViewStyle>;
};

/**
 * Date field that opens a picker dialog. Picking a day (or month) commits and
 * closes; time modes commit on every pick and close with "Concluir". "Limpar"
 * emits `""`.
 *
 * @example
 * <DatePicker label="Nascimento" value={birth} onChange={setBirth} max="2026-12-31" />
 */
export function DatePicker({
  value,
  onChange,
  label,
  helperText,
  error,
  min,
  max,
  mode = 'date',
  placeholder,
  disabled = false,
  locale = DEFAULT_LOCALE,
  wrapperStyle,
}: DatePickerProps) {
  const styles = useStyles(createStyles);
  const [open, setOpen] = useState(false);
  const text = pickMessages(DATE_PICKER_MESSAGES, locale);
  const shown = displayValue(value, mode, locale);
  const close = (): void => setOpen(false);

  return (
    <View style={[styles.wrapper, wrapperStyle]}>
      {label ? (
        <Label disabled={disabled} tone={error ? 'error' : 'muted'}>
          {label}
        </Label>
      ) : null}
      <Pressable
        role="button"
        accessibilityLabel={label ?? placeholder ?? text.placeholder}
        accessibilityValue={{ text: shown }}
        accessibilityState={{ disabled, expanded: open }}
        accessibilityHint={error}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[
          styles.field,
          open && styles.fieldOpen,
          Boolean(error) && styles.fieldError,
          disabled && styles.fieldDisabled,
        ]}>
        <Text style={[styles.value, !shown && styles.placeholder]} numberOfLines={1}>
          {shown || placeholder || text.placeholder}
        </Text>
        <Text style={styles.chevron}>▾</Text>
      </Pressable>
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : helperText ? (
        <Text style={styles.hint}>{helperText}</Text>
      ) : null}
      <DatePickerDialog
        open={open}
        value={value}
        mode={mode}
        min={min}
        max={max}
        locale={locale}
        label={label}
        labels={text}
        onChange={onChange}
        onClose={close}
      />
    </View>
  );
}
