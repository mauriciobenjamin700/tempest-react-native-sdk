import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles, useTheme } from '@/shared/hooks';
import { renderTextChildren, textOf } from '@/shared/utils';

import { androidOnly } from '../../platform';
import { createStyles } from './styles.module';

export type MaterialFloatingActionButtonPosition = 'bottom-right' | 'bottom-left' | 'none';
export type MaterialFloatingActionButtonSize = 'sm' | 'md' | 'lg';
export type MaterialFloatingActionButtonVariant = 'primary' | 'surface';

/**
 * Props of {@link MaterialFloatingActionButton}. Same fields as the web SDK
 * `FloatingActionButtonProps` (`icon`, `label`, `position`, `size`,
 * `variant`); `<button>` attributes become `PressableProps` (`onClick` →
 * `onPress`, `aria-label` → `accessibilityLabel`) and `className` → `style`.
 */
export type MaterialFloatingActionButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  /** Icon rendered inside the FAB. Required. */
  icon: ReactNode;
  /** When present, renders an extended (pill) FAB with icon + label. */
  label?: ReactNode;
  /** Corner placement (absolute, relative to the parent), or `'none'` for inline. Default `'bottom-right'`. */
  position?: MaterialFloatingActionButtonPosition;
  /** Size token: 40, 56 or 96 dp round (Material 3 small/regular/large). Default `'md'`. */
  size?: MaterialFloatingActionButtonSize;
  /** `primary` uses the accent container colors; `surface` the surface color. Default `'primary'`. */
  variant?: MaterialFloatingActionButtonVariant;
  style?: StyleProp<ViewStyle>;
};

function FabImpl({
  icon,
  label,
  position = 'bottom-right',
  size = 'md',
  variant = 'primary',
  disabled = false,
  onPress,
  accessibilityLabel,
  style,
  ...rest
}: MaterialFloatingActionButtonProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const extended = label !== undefined && label !== null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (extended ? textOf(label) : undefined)}
      accessibilityState={{ disabled: Boolean(disabled) }}
      android_ripple={{ color: theme.colors.accent, foreground: true }}
      disabled={disabled}
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.base,
        styles[`${extended ? 'extended' : 'round'}_${size}`],
        styles[`variant_${variant}`],
        position !== 'none' && styles.fixed,
        position === 'bottom-right' && styles.bottomRight,
        position === 'bottom-left' && styles.bottomLeft,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
      {...rest}>
      <View importantForAccessibility="no-hide-descendants">{icon}</View>
      {extended ? renderTextChildren(label, styles.label) : null}
    </Pressable>
  );
}

/**
 * Material 3 floating action button for Android, the native counterpart of
 * the web SDK `FloatingActionButton` with the same props. Round when only
 * `icon` is given, extended pill when `label` is set; ripple and elevation
 * follow Material 3.
 *
 * Divergences: `position` places the FAB `absolute` inside its parent (React
 * Native has no `position: fixed`), so render it as a direct child of the
 * screen container. Give an icon-only FAB an `accessibilityLabel`.
 *
 * Android-only: throws in development on other platforms and renders `null`
 * in production.
 *
 * @example
 * <MaterialFloatingActionButton icon={<Plus />} accessibilityLabel="Adicionar" onPress={create} />
 */
export const MaterialFloatingActionButton = androidOnly('MaterialFloatingActionButton', FabImpl);
