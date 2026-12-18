import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

/** One entry of a {@link SelectBaseProps.options} list. */
export type SelectOption = {
  value: string | number;
  label: string;
  disabled?: boolean;
};

/**
 * What every variant of `Select` accepts. Mirrors the web SDK
 * `SelectBaseProps`, with these platform divergences:
 * - `onChange` receives the chosen value as a string (what the web
 *   `event.target.value` holds), not a DOM event.
 * - `<option>` children are not supported: pass `options`.
 * - `wrapperClassName` → `containerStyle`; `className` → `style` (the control);
 *   `id` → `nativeID` of the control.
 */
export type SelectBaseProps = {
  options?: SelectOption[];
  /**
   * Text shown while the value is `''`. Without `clearable` it is not a list
   * entry, so it cannot be picked again (right for a required field). An
   * uncontrolled `Select` with a placeholder starts on `''`.
   */
  placeholder?: string;
  /** Keep a first entry with the placeholder text that goes back to `''`. */
  clearable?: boolean;
  /** Current value (controlled). */
  value?: string | number;
  /** Initial value (uncontrolled). Default: `''` with a placeholder, else the first option. */
  defaultValue?: string | number;
  /** Called with the chosen value, always as a string. */
  onChange?: (value: string) => void;
  disabled?: boolean;
  /** Appends the required asterisk to the label. */
  required?: boolean;
  /** Replaces the built-in chevron. */
  caretIcon?: ReactNode;
  /** `nativeID` of the control (web `id`). */
  id?: string;
  'aria-label'?: string;
  /** `nativeID` of the element that names the control (Android and web). */
  'aria-labelledby'?: string;
  /** Style of the outermost element (web `wrapperClassName`). */
  containerStyle?: StyleProp<ViewStyle>;
  /** Style of the control (web `className`). */
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** The full form field: label, control, helper text and error slot. */
export type SelectFieldProps = SelectBaseProps & {
  variant?: 'field';
  label?: string;
  helperText?: string;
  error?: string;
};

/** The control alone, sized to its content; needs an accessible name. */
export type SelectChipProps = SelectBaseProps & {
  variant: 'chip';
  'aria-label': string;
};

/** The mechanism without the look (no border, background or height). */
export type SelectBareProps = SelectBaseProps & { variant: 'bare' } & (
    | { 'aria-label': string }
    | { 'aria-labelledby': string }
  );

export type SelectProps = SelectFieldProps | SelectChipProps | SelectBareProps;
