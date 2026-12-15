import type { StyleProp, ViewStyle } from 'react-native';

/** One entry of a `MultiSelect` list. */
export type MultiSelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

/**
 * Props of `MultiSelect`. Same API as the web SDK `MultiSelectProps`;
 * divergences:
 * - `className` → `style` (outer wrapper).
 * - `portal` only applies on web. Android/iOS always open a bottom sheet in
 *   a `Modal`, which is never clipped.
 */
export type MultiSelectProps = {
  options: MultiSelectOption[];
  /** Currently selected values. */
  value: string[];
  onChange: (value: string[]) => void;
  label?: string;
  placeholder?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  /** Cap the number of selectable items. */
  maxItems?: number;
  /** Custom filter — return true to keep the option. Default: case- and accent-insensitive substring on label. */
  filter?: (option: MultiSelectOption, query: string) => boolean;
  /** Message shown when no option matches. Default `'Nenhuma opção encontrada'`; `''` hides it. */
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
};
