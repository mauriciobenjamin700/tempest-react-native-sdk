import type { ComponentRef, Ref } from 'react';
import type { StyleProp, View, ViewStyle } from 'react-native';

import type { PinInputSize, PinInputType } from './logic';

/**
 * Props for {@link PinInput}.
 *
 * Same API as the web SDK `PinInputProps`. Divergences: `id` maps to
 * `nativeID`, `className` → `style`, and the forwarded `ref` targets the
 * wrapping `View`. Cell labels use the web SDK pt-BR default ("Dígito N").
 */
export type PinInputProps = {
  /** Number of cells. Default `6`. */
  length?: number;
  /** Allowed character set. `numeric` (default) rejects letters. */
  type?: PinInputType;
  /** Visual size. Default `'md'`. */
  size?: PinInputSize;
  /** Controlled value. */
  value?: string;
  /** Initial value (uncontrolled mode). */
  defaultValue?: string;
  /** Fires on every change with the current concatenated value. */
  onChange?: (value: string) => void;
  /** Fires when the user fills the last cell. */
  onComplete?: (value: string) => void;
  /** Show characters obscured. Default `false`. */
  masked?: boolean;
  /** Label rendered above the cells. */
  label?: string;
  /** Helper text below the cells (read as `accessibilityHint` on the first cell). */
  helperText?: string;
  /** Error message — turns cells red and replaces helperText. */
  error?: string;
  /** Disable all cells. */
  disabled?: boolean;
  /** Auto-focus the first cell on mount. Default `false`. */
  autoFocus?: boolean;
  /** Identifier of the wrapper (web `id`, mapped to `nativeID`). */
  id?: string;
  /** Style of the wrapper (web `className`). */
  style?: StyleProp<ViewStyle>;
  /** Test identifier of the wrapper. */
  testID?: string;
  /** Ref to the wrapping `View`. */
  ref?: Ref<ComponentRef<typeof View>>;
};
