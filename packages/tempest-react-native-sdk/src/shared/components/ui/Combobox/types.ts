import type { StyleProp, ViewStyle } from 'react-native';

import type { TempestLocale } from '../../../../services/i18n/tempestLocale';

/**
 * One entry of a `Combobox` list. `value` may be a string or a number, like
 * `SelectOption`; `onChange` hands back the option's own value.
 */
export type ComboboxOption<V extends string | number = string> = {
  value: V;
  label: string;
  disabled?: boolean;
};

/**
 * Props of `Combobox`. Same API as the web SDK `ComboboxProps`; divergences:
 * - `className` → `style` (outer wrapper).
 * - Option values may be numbers (`V`), as in `Select`; the web takes strings.
 * - `required` (label asterisk, `aria-required` on web) is a native addition
 *   shared with `Select`.
 * - `portal` only applies on web. Android/iOS always open a bottom sheet in
 *   a `Modal`, which is never clipped.
 */
export type ComboboxProps<V extends string | number = string> = {
  options: ComboboxOption<V>[];
  /** Selected value; `''` (or any value with no option) shows the placeholder. */
  value: V | '';
  onChange: (value: V) => void;
  label?: string;
  /** Placeholder; wins over `tempest.picker.placeholder` ("Selecione"). */
  placeholder?: string;
  helperText?: string;
  error?: string;
  /** Appends the required asterisk to the label. */
  required?: boolean;
  disabled?: boolean;
  /** Custom filter — return true to keep the option. Default: case- and accent-insensitive substring on label. */
  filter?: (option: ComboboxOption<V>, query: string) => boolean;
  /** Message shown when no option matches; wins over `tempest.picker.empty` ("Nenhuma opção encontrada"). `''` hides it. */
  emptyMessage?: string;
  /**
   * Web: render the list in a portal at the end of `document.body`, placed
   * under the field with `position: fixed`. Default `true`. It escapes the
   * stacking context of every wrapper `View` (react-native-web gives each one
   * `z-index: 0`) and the clip of an ancestor `ScrollView`, takes the field's
   * width, flips above the field when there is no room below, and follows it
   * on scroll, resize and when the field changes size. `false` anchors it in
   * flow. Ignored on Android/iOS (bottom sheet).
   */
  portal?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** Language of the built-in texts (`tempest.picker.*`). Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
};
