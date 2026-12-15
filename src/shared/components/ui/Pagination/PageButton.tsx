import { Pressable, Text } from 'react-native';

import { useStyles } from '@/shared/hooks';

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
};

/**
 * One square button of the `Pagination` row (arrow, page number or page
 * size). The active page reports `selected` for `role="button"` and `checked`
 * for `role="radio"`, the native stand-ins for `aria-current="page"`.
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
}: PageButtonProps) {
  const styles = useStyles(createStyles);

  return (
    <Pressable
      role={role}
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
