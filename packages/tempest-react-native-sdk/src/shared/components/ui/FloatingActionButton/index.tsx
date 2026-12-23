import { type ReactNode, useEffect } from 'react';
import { Pressable, type PressableProps, type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren, textOf } from '../../../utils/renderTextChildren';

import { createStyles } from './styles.module';

export type FloatingActionButtonPosition = 'bottom-right' | 'bottom-left' | 'none';
export type FloatingActionButtonSize = 'sm' | 'md' | 'lg';
export type FloatingActionButtonVariant = 'primary' | 'surface';

/**
 * Props of {@link FloatingActionButton}. Mirrors the web SDK
 * `FloatingActionButtonProps`.
 *
 * Platform divergences: `<button>` attributes become `PressableProps`
 * (`onPress`, `disabled`, `aria-label`...); `className` becomes `style`;
 * `position` pins the FAB with `position: absolute` to the nearest positioned
 * parent (usually the screen), since React Native has no `position: fixed`.
 */
export type FloatingActionButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  /** Icon rendered inside the FAB. Required. A string or emoji (`"+"`) is wrapped in a `Text`. */
  icon: ReactNode;
  /** When present, renders an extended (pill) FAB with icon + label. */
  label?: ReactNode;
  /** Corner placement, or `"none"` for inline. Default `"bottom-right"`. */
  position?: FloatingActionButtonPosition;
  /** Size token. Default `"md"`. */
  size?: FloatingActionButtonSize;
  /** Visual style. Default `"primary"`. */
  variant?: FloatingActionButtonVariant;
  style?: StyleProp<ViewStyle>;
};

/**
 * Material Floating Action Button: round with only an `icon`, extended pill
 * with a `label`. Pinned to the bottom-right corner by default; set
 * `position="none"` to place it inline.
 *
 * The accessible name is `aria-label`, else `accessibilityLabel`, else the
 * text of `label`. An icon-only FAB with none of them has no name for screen
 * readers, so it logs a `console.warn` once per mount in development, like
 * `MaterialFloatingActionButton`.
 *
 * @example
 * <FloatingActionButton icon={<PlusIcon />} aria-label="Adicionar" onPress={create} />
 */
export function FloatingActionButton({
  icon,
  label,
  position = 'bottom-right',
  size = 'md',
  variant = 'primary',
  disabled,
  style,
  accessibilityLabel,
  'aria-label': ariaLabel,
  ...rest
}: FloatingActionButtonProps) {
  const styles = useStyles(createStyles);
  const extended = label !== undefined;
  const name = ariaLabel ?? accessibilityLabel ?? textOf(label);
  const unnamed = !name;
  useEffect(() => {
    if (__DEV__ && unnamed) {
      console.warn(
        '[tempest-react-native-sdk] <FloatingActionButton> has no accessible name: ' +
          'pass `aria-label` (or `accessibilityLabel`) to an icon-only FAB, or a text `label`.'
      );
    }
  }, [unnamed]);

  return (
    <Pressable
      role="button"
      aria-label={name}
      accessibilityLabel={name}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      {...rest}
      style={({ pressed }) => [
        styles.fab,
        styles[`size_${size}`],
        styles[`variant_${variant}`],
        extended ? styles[`extended_${size}`] : styles.round,
        position === 'bottom-right' && styles.bottomRight,
        position === 'bottom-left' && styles.bottomLeft,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}>
      <View aria-hidden style={styles.icon}>
        {renderTextChildren(icon, [styles.iconText, styles[`label_${variant}`]])}
      </View>
      {extended
        ? renderTextChildren(label, [styles.label, styles[`label_${variant}`]])
        : null}
    </Pressable>
  );
}
