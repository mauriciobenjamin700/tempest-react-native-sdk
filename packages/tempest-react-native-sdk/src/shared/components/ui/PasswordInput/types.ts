import type { ComponentRef, Ref } from 'react';
import type {
  StyleProp,
  TextInput,
  TextInputProps,
  ViewStyle,
} from 'react-native';

import type { TempestLocale } from '../../../../services/i18n/tempestLocale';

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
 * - Default labels come from the `I18nProvider` catalog
 *   (`tempest.password.show` / `.hide`, `tempest.password.strength0`–`4`),
 *   else the built-in table in the provider's language, else pt-BR. `locale`
 *   is a native addition.
 * - `ref` (a React 19 prop) targets the inner `TextInput`, like the web
 *   `forwardRef` to `<input>`, so `ref.current.focus()` works.
 * - React Native has no `aria-invalid`: the error is read via
 *   `accessibilityHint`. The web `aria-pressed` toggle maps to
 *   `accessibilityRole="togglebutton"` + `accessibilityState.checked` on
 *   Android/iOS and stays `aria-pressed` on web (see `toggleA11yProps`).
 * - Defaults `autoCapitalize="none"`, `autoCorrect={false}`, and
 *   `spellCheck={false}` (overridable).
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
  /** Custom labels per strength level (5 entries); win over `tempest.password.strength0`–`4`. */
  strengthLabels?: readonly [string, string, string, string, string];
  /** Custom toggle button labels for accessibility; win over `tempest.password.show` / `.hide`. */
  toggleLabels?: { show: string; hide: string };
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Style of the outer wrapper (web `className`). */
  containerStyle?: StyleProp<ViewStyle>;
  /** Ref to the inner `TextInput`. */
  ref?: Ref<ComponentRef<typeof TextInput>>;
};
