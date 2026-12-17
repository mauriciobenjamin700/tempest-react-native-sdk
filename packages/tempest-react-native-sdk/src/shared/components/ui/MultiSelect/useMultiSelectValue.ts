import type { MultiSelectOption } from './types';

/** What {@link useMultiSelectValue} derives from the `MultiSelect` props. */
export type MultiSelectValueState = {
  /** Selected values, for O(1) lookups. */
  selected: Set<string>;
  /** Whether `maxItems` has been reached. */
  atMax: boolean;
  /** Selected options in selection order (unknown values are skipped). */
  selectedOptions: MultiSelectOption[];
  /** Removes one value. */
  remove: (item: string) => void;
  /** Adds or removes a value; adding is ignored at the cap. */
  toggle: (item: string) => void;
  /** Option disabled by itself, or unselected while at the cap. */
  isDisabled: (option: MultiSelectOption) => boolean;
};

/**
 * Selection rules of `MultiSelect`, ported from the web SDK: toggling a
 * selected value removes it, adding is blocked at `maxItems`, and chips keep
 * the order values were picked in.
 *
 * @param options - Every option.
 * @param value - Selected values.
 * @param onChange - Receives the next selection.
 * @param maxItems - Optional cap.
 * @returns {@link MultiSelectValueState}.
 */
export function useMultiSelectValue(
  options: MultiSelectOption[],
  value: string[],
  onChange: (value: string[]) => void,
  maxItems?: number
): MultiSelectValueState {
  const selected = new Set(value);
  const atMax = maxItems !== undefined && value.length >= maxItems;
  const selectedOptions = value
    .map((item) => options.find((option) => option.value === item))
    .filter((option): option is MultiSelectOption => Boolean(option));

  function remove(item: string): void {
    onChange(value.filter((current) => current !== item));
  }

  function toggle(item: string): void {
    if (selected.has(item)) {
      remove(item);
    } else if (!atMax) {
      onChange([...value, item]);
    }
  }

  function isDisabled(option: MultiSelectOption): boolean {
    return Boolean(option.disabled) || (!selected.has(option.value) && atMax);
  }

  return { selected, atMax, selectedOptions, remove, toggle, isDisabled };
}
