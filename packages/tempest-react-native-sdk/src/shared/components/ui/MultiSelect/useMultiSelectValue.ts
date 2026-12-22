import type { MultiSelectOption } from './types';

/** What {@link useMultiSelectValue} derives from the `MultiSelect` props. */
export type MultiSelectValueState<V extends string | number = string> = {
  /** Selected values, for O(1) lookups. */
  selected: Set<V>;
  /** Whether `maxItems` has been reached. */
  atMax: boolean;
  /** Selected options in selection order (unknown values are skipped). */
  selectedOptions: MultiSelectOption<V>[];
  /** Removes one value. */
  remove: (item: V) => void;
  /** Adds or removes a value; adding is ignored at the cap. */
  toggle: (item: V) => void;
  /** Option disabled by itself, or unselected while at the cap. */
  isDisabled: (option: MultiSelectOption<V>) => boolean;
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
export function useMultiSelectValue<V extends string | number>(
  options: MultiSelectOption<V>[],
  value: V[],
  onChange: (value: V[]) => void,
  maxItems?: number
): MultiSelectValueState<V> {
  const selected = new Set(value);
  const atMax = maxItems !== undefined && value.length >= maxItems;
  const selectedOptions = value
    .map((item) => options.find((option) => option.value === item))
    .filter((option): option is MultiSelectOption<V> => Boolean(option));

  function remove(item: V): void {
    onChange(value.filter((current) => current !== item));
  }

  function toggle(item: V): void {
    if (selected.has(item)) {
      remove(item);
    } else if (!atMax) {
      onChange([...value, item]);
    }
  }

  function isDisabled(option: MultiSelectOption<V>): boolean {
    return Boolean(option.disabled) || (!selected.has(option.value) && atMax);
  }

  return { selected, atMax, selectedOptions, remove, toggle, isDisabled };
}
