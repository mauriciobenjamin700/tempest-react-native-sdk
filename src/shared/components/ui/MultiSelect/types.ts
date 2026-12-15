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
 * - `portal` is accepted for source compatibility and ignored: the native
 *   list is a bottom sheet (a `Modal`, never clipped) and the web list is
 *   anchored in flow.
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
  /** Ignored on React Native, see {@link MultiSelectProps}. */
  portal?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};
