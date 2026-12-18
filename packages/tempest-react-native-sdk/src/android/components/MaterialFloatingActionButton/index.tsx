import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../shared/hooks/useStyles';
import { useTheme } from '../../../shared/hooks/useTheme';
import { renderTextChildren, textOf } from '../../../shared/utils/renderTextChildren';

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
  /**
   * Size token: 40, 56 or 72 dp round, as in the web SDK. Material 3's large
   * FAB is 96 dp; pass `style` to get it. Default `'md'`.
   */
  size?: MaterialFloatingActionButtonSize;
  /**
   * `primary` is the accent fill with `accentText` (Material 3 `primary` /
   * `onPrimary`, the web `--tempest-primary` pair); `surface` is the surface
   * fill with `text`. Default `'primary'`.
   */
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
  const extended = label !== undefined;
  const primary = variant === 'primary';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? textOf(label)}
      accessibilityState={{ disabled: Boolean(disabled) }}
      android_ripple={{ color: primary ? theme.colors.accentText : theme.colors.accent, foreground: true }}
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
      <View importantForAccessibility="no-hide-descendants">
        {renderTextChildren(icon, [styles.label, primary ? styles.labelPrimary : styles.labelSurface])}
      </View>
      {extended
        ? renderTextChildren(label, [styles.label, primary ? styles.labelPrimary : styles.labelSurface])
        : null}
    </Pressable>
  );
}

/**
 * Material 3 floating action button for Android, the native counterpart of
 * the web SDK `FloatingActionButton` with the same props. Round when only
 * `icon` is given, extended pill when `label` is set; ripple and elevation
 * follow Material 3.
 *
 * Extended whenever `label` is not `undefined` (`label={null}` included), as
 * on the web. Only text `icon` values (string/number) are wrapped in `Text`
 * and receive `accentText` (`primary`) or `text` (`surface`); element icons are
 * not recolored, so give them a contrasting color.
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
