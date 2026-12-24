import type { ComponentRef, ReactNode, Ref } from 'react';
import type { StyleProp, TextInput, TextInputProps, ViewStyle } from 'react-native';

/** Visual size of {@link Input} — drives height, padding and font size. */
export type InputSize = 'sm' | 'md' | 'lg';

/**
 * Props for {@link Input}.
 *
 * Same names as the web SDK `InputProps` (`label`, `helperText`, `error`,
 * `required`, `leftIcon`, `rightIcon`, `size`, `ref`), with these platform
 * divergences:
 * - `wrapperClassName` → `containerStyle`; `className` → `style`.
 * - `onChange(event)` → `onChangeText(value)` (the `TextInput` contract).
 * - `ref` (a React 19 prop) targets the inner `TextInput`, like the web
 *   `forwardRef` to `<input>`, so `ref.current.focus()` works.
 * - `disabled` is also accepted and maps to `editable={false}`.
 *
 * `hint`, `leftSlot` and `rightSlot` are the original native names and keep
 * working as deprecated aliases; when both names are set the web name wins.
 */
export type InputProps = TextInputProps & {
  /** Label rendered above the field. */
  label?: string;
  /** Helper text below the field — replaced by `error` when set. */
  helperText?: string;
  /** @deprecated Use `helperText` (web SDK name). */
  hint?: string;
  /** Error message. Turns the border red and replaces the helper text. */
  error?: string;
  /** Appends a required asterisk to the label. */
  required?: boolean;
  /** Adornment rendered before the text, inside the field border. */
  leftIcon?: ReactNode;
  /** Adornment rendered after the text, inside the field border. */
  rightIcon?: ReactNode;
  /** @deprecated Use `leftIcon` (web SDK name). */
  leftSlot?: ReactNode;
  /** @deprecated Use `rightIcon` (web SDK name). */
  rightSlot?: ReactNode;
  /** Disables the field (alias of `editable={false}`, the web `disabled`). Default `false`. */
  disabled?: boolean;
  /** Visual size. Default `'md'`. */
  size?: InputSize;
  /** Style of the outer wrapper (web `wrapperClassName`). */
  containerStyle?: StyleProp<ViewStyle>;
  /** Ref to the inner `TextInput`. */
  ref?: Ref<ComponentRef<typeof TextInput>>;
};
