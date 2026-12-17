import type { ReactNode } from 'react';
import {
  type GestureResponderEvent,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { useControllableState } from '../internal/useControllableState';
import { ThemedText } from '../ThemedText';
import { pressedA11yProps } from './a11y';
import { createStyles } from './styles.module';

export type ToggleSize = 'sm' | 'md' | 'lg';
export type ToggleVariant = 'default' | 'outline';

/**
 * Props of {@link Toggle}. Mirrors the web SDK `ToggleProps`.
 *
 * Platform divergences: `onClick` becomes `onPress` (calling
 * `event.preventDefault()` inside it still cancels the toggle when the event
 * supports it); `className` becomes `style`; text-like children (strings,
 * numbers or arrays mixing them) are wrapped in a themed `Text` since React
 * Native cannot render bare text in a view.
 */
export type ToggleProps = Omit<
  PressableProps,
  'style' | 'children' | 'disabled'
> & {
  /** Controlled pressed state. When provided the component is controlled. */
  pressed?: boolean;
  /** Initial pressed state for the uncontrolled variant. Default `false`. */
  defaultPressed?: boolean;
  /** Fired with the next pressed state whenever the toggle is activated. */
  onPressedChange?: (pressed: boolean) => void;
  /** Visual size. Default `'md'`. */
  size?: ToggleSize;
  /** Visual style. Default `'default'`. */
  variant?: ToggleVariant;
  /** Disables interaction and dims the button. */
  disabled?: boolean;
  /** Style of the button (replaces `className`). */
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

/**
 * A pressable two-state button, like a checkbox styled as a button. Works
 * controlled (`pressed` + `onPressedChange`) or uncontrolled
 * (`defaultPressed`). Announced as a toggle button on native and as
 * `aria-pressed` on web.
 *
 * @param props - {@link ToggleProps}.
 * @returns The toggle button.
 */
export function Toggle({
  pressed,
  defaultPressed = false,
  onPressedChange,
  size = 'md',
  variant = 'default',
  disabled = false,
  onPress,
  style,
  children,
  ...rest
}: ToggleProps) {
  const styles = useStyles(createStyles);
  const [isPressed, setPressed] = useControllableState(
    pressed,
    defaultPressed,
    onPressedChange
  );

  function handlePress(event: GestureResponderEvent): void {
    onPress?.(event);
    if (event?.isDefaultPrevented?.()) {
      return;
    }
    setPressed(!isPressed);
  }

  return (
    <Pressable
      {...pressedA11yProps(isPressed, disabled)}
      disabled={disabled}
      onPress={handlePress}
      style={({ pressed: touching }) => [
        styles.base,
        styles[`size_${size}`],
        variant === 'outline' && styles.outline,
        isPressed && styles.on,
        isPressed && variant === 'outline' && styles.outlineOn,
        touching && !disabled && styles.touching,
        disabled && styles.disabled,
        style,
      ]}
      {...rest}>
      {renderTextChildren(children, (text) => (
        <ThemedText
          style={[styles.label, styles[`label_${size}`], isPressed && styles.labelOn]}>
          {text}
        </ThemedText>
      ))}
    </Pressable>
  );
}
