import type { StyleProp, TextInputProps, ViewStyle } from 'react-native';

import type { PasswordStrength } from './strength';

/**
 * Props for {@link PasswordInput}.
 *
 * Same API as the web SDK `PasswordInputProps` (`label`, `helperText`,
 * `error`, `size`, `showStrength`, `strength`, `strengthLabels`,
 * `toggleLabels`, `value`, `defaultValue`), with these platform divergences:
 * - `className` → `containerStyle` (wrapper) and `style` (the `TextInput`).
 * - `onChange(event)` → `onChangeText(value)`; `disabled` maps to
 *   `editable={false}`.
 * - `type` is replaced by `secureTextEntry`, which the component owns.
 * - Default labels are the web SDK pt-BR strings (no i18n provider yet).
 * - React Native has no `aria-invalid`/`aria-pressed`: the error is read via
 *   `accessibilityHint` and the toggle's label flips between show/hide.
 */
export type PasswordInputProps = Omit<TextInputProps, 'secureTextEntry'> & {
  /** Label rendered above the input. */
  label?: string;
  /** Helper text below — replaced by `error` when set. */
  helperText?: string;
  /** Error message. Turns the border red and marks the field invalid. */
  error?: string;
  /** Appends a required asterisk to the label. */
  required?: boolean;
  /** Disables the field and the toggle. */
  disabled?: boolean;
  /** Visual size of the input. Default `'md'`. */
  size?: 'sm' | 'md' | 'lg';
  /** Show a strength meter below the field. Default `false`. */
  showStrength?: boolean;
  /** Override the automatic strength calc (0–4). */
  strength?: PasswordStrength;
  /** Custom labels per strength level (5 entries). */
  strengthLabels?: readonly [string, string, string, string, string];
  /** Custom toggle button labels for accessibility. */
  toggleLabels?: { show: string; hide: string };
  /** Style of the outer wrapper (web `className`). */
  containerStyle?: StyleProp<ViewStyle>;
};
