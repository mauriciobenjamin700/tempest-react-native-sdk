import { Platform, Pressable, Text } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import type { RovingOptionProps } from '../internal/useRovingOptions';
import { createStyles } from './styles.module';

/** Props of {@link PageButton}. */
export type PageButtonProps = {
  text: string;
  onPress: () => void;
  accessibilityLabel?: string;
  active?: boolean;
  disabled?: boolean;
  role?: 'button' | 'radio';
  onLayoutX?: (x: number) => void;
  rovingProps?: RovingOptionProps;
};

/**
 * One square button of the `Pagination` row (arrow, page number or page
 * size). Exposes `aria-current="page"` on web for the active page button and
 * `aria-checked` for `role="radio"`, while keeping `accessibilityState` for
 * native screen readers.
 *
 * @returns The pressable cell.
 */
export function PageButton({
  text,
  onPress,
  accessibilityLabel,
  active = false,
  disabled = false,
  role = 'button',
  onLayoutX,
  rovingProps,
}: PageButtonProps) {
  const styles = useStyles(createStyles);
  const webCurrentProps: Record<string, string> =
    Platform.OS === 'web' && role === 'button' && active
      ? { 'aria-current': 'page' }
      : {};

  return (
    <Pressable
      {...rovingProps}
      {...webCurrentProps}
      role={role}
      hitSlop={4}
      aria-checked={role === 'radio' ? active : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={
        role === 'radio' ? { checked: active, disabled } : { selected: active, disabled }
      }
      disabled={disabled}
      onPress={disabled ? undefined : onPress}
      onLayout={onLayoutX ? (event) => onLayoutX(event.nativeEvent.layout.x) : undefined}
      style={({ pressed }) => [
        styles.page,
        active && styles.pageActive,
        pressed && !disabled && styles.pagePressed,
        disabled && styles.pageDisabled,
      ]}>
      <Text style={[styles.pageText, active && styles.pageTextActive]}>{text}</Text>
    </Pressable>
  );
}
