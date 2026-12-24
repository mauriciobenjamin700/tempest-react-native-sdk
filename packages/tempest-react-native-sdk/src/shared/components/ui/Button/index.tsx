import { ActivityIndicator, type GestureResponderEvent, Pressable, Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';

import { openButtonHref, resolveButtonHref } from './href';
import {
  buttonForegroundColor,
  createStyles,
  iconOnlyHitSlop,
  pressedLabelStyle,
} from './styles.module';
import type { ButtonProps } from './types';

export type { ButtonProps, ButtonSize, ButtonVariant } from './types';

/**
 * The design system's action button: a `Pressable` with eight variants, five
 * sizes and a loading state that keeps the layout.
 *
 * `iconOnly` paints a square with only the icons, named by `aria-label`,
 * `accessibilityLabel` or `label`; `pill` rounds it fully. With `href` it is
 * announced as a link and navigates on press (see {@link ButtonProps.href});
 * a `loading`, `disabled` or unsafe-`href` link does not navigate.
 *
 * @example
 * <Button label="Salvar" loading={saving} onPress={save} />
 * <Button label="Excluir" variant="danger" leftIcon={<Icon name="trash" />} onPress={remove} />
 * <Button label="Fechar" iconOnly variant="ghost" leftIcon={<Icon name="close" />} onPress={close} />
 * <Button label="Ver perfil" variant="link" href="/perfil" />
 *
 * @param props - {@link ButtonProps}.
 * @returns The button element.
 */
export function Button({
  label,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  iconOnly = false,
  pill = false,
  href,
  leftIcon,
  rightIcon,
  onPress,
  style,
  accessibilityLabel,
  'aria-label': ariaLabel,
  ...rest
}: ButtonProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const isLink = href !== undefined;
  const target = resolveButtonHref(href);
  const blocked = Boolean(disabled) || (isLink && target === undefined);
  const inactive = blocked || loading;
  const name = ariaLabel ?? accessibilityLabel ?? (iconOnly ? label : undefined);
  const slop = iconOnly ? iconOnlyHitSlop(theme, size) : undefined;

  const handlePress = (event: GestureResponderEvent): void => {
    onPress?.(event);
    if (target === undefined || event?.defaultPrevented) return;
    openButtonHref(target);
  };

  return (
    <Pressable
      accessibilityRole={isLink ? 'link' : 'button'}
      accessibilityState={{ disabled: inactive, busy: loading }}
      accessibilityLabel={name}
      aria-busy={loading || undefined}
      hitSlop={slop}
      disabled={inactive}
      onPress={inactive ? undefined : isLink ? handlePress : onPress}
      style={({ pressed }) => [
        styles.base,
        styles[`size_${size}`],
        styles[`variant_${variant}`],
        iconOnly && styles[`square_${size}`],
        pill && styles.pill,
        fullWidth && styles.fullWidth,
        pressed && !inactive && styles.pressed,
        pressed && !inactive && variant === 'outline' && styles.pressed_outline,
        blocked && styles.disabled,
        style,
      ]}
      {...rest}>
      {({ pressed }) => (
        <>
          {loading ? (
            <View testID="tempest-button-spinner" aria-hidden style={styles.spinner}>
              <ActivityIndicator size="small" color={buttonForegroundColor(theme, variant)} />
            </View>
          ) : null}
          <View style={[styles.content, loading && styles.hidden]}>
            {leftIcon}
            {iconOnly ? null : (
              <Text
                style={[
                  styles.label,
                  styles[`labelSize_${size}`],
                  { color: buttonForegroundColor(theme, variant) },
                  pressed && !inactive && pressedLabelStyle(theme, variant),
                ]}>
                {label}
              </Text>
            )}
            {rightIcon}
          </View>
        </>
      )}
    </Pressable>
  );
}
