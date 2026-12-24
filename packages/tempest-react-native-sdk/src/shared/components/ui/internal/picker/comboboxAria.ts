import { pickerOptionId } from './OptionList';
import { type WebAriaProps, webAriaProps } from './webAria';

/** The picker state {@link comboboxAria} reads. */
export type ComboboxAriaState = {
  open: boolean;
  activeIndex: number;
  /** Options currently listed. */
  filtered: readonly unknown[];
};

/**
 * Web ARIA of an editable combobox input (`Combobox`, `MultiSelect`):
 * `aria-autocomplete="list"`, `aria-controls` pointing at the listbox,
 * `aria-invalid` and `aria-activedescendant` on the active option while the
 * list is open and not empty. Empty on Android/iOS.
 *
 * @param listId - `nativeID` of the listbox.
 * @param state - {@link ComboboxAriaState}.
 * @param invalid - Whether the field has an error.
 * @param describedBy - `nativeID` of the helper or error message, if any.
 * @param required - Whether the field is required (`aria-required`).
 * @returns Props to spread on the input.
 */
export function comboboxAria(
  listId: string,
  { open, activeIndex, filtered }: ComboboxAriaState,
  invalid: boolean,
  describedBy?: string,
  required?: boolean
): WebAriaProps {
  return webAriaProps({
    'aria-autocomplete': 'list',
    'aria-controls': listId,
    'aria-invalid': invalid || undefined,
    'aria-required': required || undefined,
    'aria-describedby': describedBy,
    'aria-activedescendant':
      open && activeIndex < filtered.length ? pickerOptionId(listId, activeIndex) : undefined,
  });
}
