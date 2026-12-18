import { useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { assertIOS } from '../internal/assertIOS';
import { FieldFrame } from '../internal/FieldFrame';
import {
  accessibilityLabel,
  datePickerStyle,
  disabled as disabledModifier,
  labelsHidden,
  SwiftDatePicker,
} from '../internal/swiftUI';
import { ThemedHost } from '../internal/ThemedHost';
import {
  type DatePickerMode,
  formatDateValue,
  parseDateValue,
  resolveDateRange,
  resolveEmptySelection,
} from './dateValue';

export type { DatePickerMode } from './dateValue';

/** SwiftUI presentation of {@link DatePicker}; iOS-only extra. */
export type DatePickerPresentation = 'automatic' | 'compact' | 'graphical' | 'wheel';

/**
 * Props of the iOS {@link DatePicker}. Mirrors the web SDK `DatePickerProps`.
 *
 * Platform divergences: `mode` has no `month` (SwiftUI has no month-only
 * picker); `className` / `wrapperClassName` become `style`; `<input>`
 * attributes (`name`, `ref`, `required`...) are not available. `presentation`
 * is an iOS-only addition mapped to SwiftUI's `datePickerStyle`.
 */
export type DatePickerProps = {
  /** `YYYY-MM-DD`, `YYYY-MM-DDTHH:mm` or `HH:mm` (by `mode`), or `''`. */
  value: string;
  /** Called with the picked value, in the same format as `value`. */
  onChange: (value: string) => void;
  label?: string;
  helperText?: string;
  error?: string;
  /** Lower bound, in the `value` format. */
  min?: string;
  /** Upper bound, in the `value` format. */
  max?: string;
  /** `date` (default), `datetime-local` or `time`. */
  mode?: DatePickerMode;
  disabled?: boolean;
  /** SwiftUI style. Default `automatic` (compact field that opens a calendar). */
  presentation?: DatePickerPresentation;
  style?: StyleProp<ViewStyle>;
};

const COMPONENTS: Record<DatePickerMode, ('date' | 'hourAndMinute')[]> = {
  date: ['date'],
  'datetime-local': ['date', 'hourAndMinute'],
  time: ['hourAndMinute'],
};

/**
 * Native SwiftUI date/time picker (`@expo/ui`) with the web SDK `DatePicker`
 * API: a controlled string `value` in the `<input type={mode}>` format, so the
 * same form state works with the web SDK and with this component.
 *
 * iOS-only (`tempest-react-native-sdk/ios`): throws in `__DEV__` and renders
 * `null` in production on other platforms. An empty `value` displays a stable
 * fallback (today, clamped to `min`/`max`) without firing `onChange` on mount;
 * tapping that already-shown date will not fire `onChange` because SwiftUI sees
 * no change. Reversed bounds (`min > max`) are both ignored.
 *
 * @param props - {@link DatePickerProps}.
 * @returns The framed native picker, or `null` off iOS in production.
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
  disabled = false,
  presentation = 'automatic',
  style,
}: DatePickerProps) {
  const [now] = useState(() => new Date());

  if (!assertIOS('DatePicker')) {
    return null;
  }
  const range = resolveDateRange(min, max, mode);
  const selection = parseDateValue(value, mode) ?? resolveEmptySelection(now, range, mode);
  const modifiers = [labelsHidden(), datePickerStyle(presentation), disabledModifier(disabled)];
  if (label) {
    modifiers.push(accessibilityLabel(label));
  }

  return (
    <FieldFrame label={label} helperText={helperText} error={error} disabled={disabled} style={style}>
      <ThemedHost matchContents>
        <SwiftDatePicker
          title={label}
          selection={selection}
          range={range}
          displayedComponents={COMPONENTS[mode]}
          onDateChange={(date) => onChange(formatDateValue(date, mode))}
          modifiers={modifiers}
        />
      </ThemedHost>
    </FieldFrame>
  );
}
