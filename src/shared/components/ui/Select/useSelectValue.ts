import { useState } from 'react';

import { useControllableState } from '../internal/useControllableState';
import type { SelectBaseProps, SelectOption } from './types';

/** What {@link useSelectValue} resolves for `Select`. */
export type SelectValueState = {
  /** The list as shown: the clearable entry first, then `options`. */
  entries: SelectOption[];
  /** Current value as a string (`''` means unset). */
  current: string;
  /** Index of `current` in `entries`, `-1` when nothing matches. */
  selectedIndex: number;
  /** Changes the value and notifies `onChange` (skipped when unchanged). */
  choose: (value: string) => void;
};

/**
 * Resolves the value of a `Select` with the web SDK start rules: an
 * uncontrolled field with `placeholder` or `clearable` and no `defaultValue`
 * starts on `''`; without them it starts on the first option, as an HTML
 * `<select>` does. Values are compared as strings.
 *
 * The first-option fallback follows `options` while the uncontrolled value is
 * still `''`: options that arrive after mount (loaded asynchronously) show
 * their first entry, as an HTML `<select>` would, instead of an empty control.
 *
 * @param props - The value-related props of `Select`.
 * @returns {@link SelectValueState}.
 */
export function useSelectValue({
  options = [],
  placeholder,
  clearable = false,
  value,
  defaultValue,
  onChange,
}: SelectBaseProps): SelectValueState {
  const entries: SelectOption[] = clearable
    ? [{ value: '', label: placeholder ?? '' }, ...options]
    : options;
  const fallback =
    placeholder !== undefined || clearable ? '' : String(options[0]?.value ?? '');
  const [stored, setCurrent] = useControllableState(
    value === undefined ? undefined : String(value),
    defaultValue === undefined ? fallback : String(defaultValue),
    onChange
  );
  const [touched, setTouched] = useState(false);
  const current = value === undefined && !touched && stored === '' ? fallback : stored;
  const selectedIndex = entries.findIndex((option) => String(option.value) === current);

  function choose(next: string): void {
    setTouched(true);
    if (next !== current) {
      setCurrent(next);
    }
  }

  return { entries, current, selectedIndex, choose };
}
