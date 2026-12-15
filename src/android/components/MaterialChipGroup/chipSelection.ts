export type MaterialChipGroupType = 'single' | 'multiple';

/**
 * Normalizes a single/multiple value into the list of selected values.
 *
 * @param value - `string`, `string[]` or `undefined`.
 * @returns Selected values; `''` and `undefined` mean none.
 */
export function toSelection(value: string | string[] | undefined): string[] {
  if (value === undefined || value === '') {
    return [];
  }
  return Array.isArray(value) ? value : [value];
}

/**
 * Computes the next group value after a chip is toggled, with the same rules
 * as the web SDK `ToggleGroup`: `single` selects the chip or clears it
 * (`''`) when it was already selected; `multiple` adds or removes it.
 *
 * @param type - Selection mode.
 * @param selected - Current selection.
 * @param chip - Value of the toggled chip.
 * @returns `string` for `single`, `string[]` for `multiple`.
 */
export function toggleChip(
  type: MaterialChipGroupType,
  selected: string[],
  chip: string
): string | string[] {
  const isOn = selected.includes(chip);
  if (type === 'single') {
    return isOn ? '' : chip;
  }
  return isOn ? selected.filter((item) => item !== chip) : [...selected, chip];
}
