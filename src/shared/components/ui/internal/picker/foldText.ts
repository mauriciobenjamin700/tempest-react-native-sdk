/**
 * Reduces text to what a PT-BR search compares: no diacritics, lowercase.
 *
 * Ported from the web SDK `foldText`: `toLowerCase` alone leaves "joao"
 * unable to find "João". NFD splits each accented letter into the base letter
 * plus a combining mark, and the marks are dropped (`ç` folds to `c`).
 *
 * @param text - Any text.
 * @returns The text with combining marks removed, lowercased.
 */
export function foldText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/** The minimum shape the picker internals need from an option. */
export type PickerOption = {
  value: string | number;
  label: string;
  disabled?: boolean;
};

/**
 * Default option filter of `Combobox` and `MultiSelect`: case- and
 * accent-insensitive substring on the label ("sao" finds "São Paulo").
 *
 * @param option - Option being tested.
 * @param query - Current search text.
 * @returns `true` to keep the option.
 */
export function defaultPickerFilter(option: PickerOption, query: string): boolean {
  if (!query) {
    return true;
  }
  return foldText(option.label).includes(foldText(query));
}
