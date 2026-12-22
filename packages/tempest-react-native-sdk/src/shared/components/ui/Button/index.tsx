import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  type PressableProps,
  type StyleProp,
  Text,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';

import { createStyles, spinnerColor } from './styles.module';

/**
 * Look of a {@link Button}: `primary` (solid accent), `secondary` (neutral
 * surface with border), `ghost` (transparent, accent text) and `danger`
 * (solid danger, for destructive actions). The web SDK also has `success`,
 * `soft`, `outline` and `link`, not ported yet.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
/** Padding step of a {@link Button}. The web `xs` and `xl` steps are not ported. */
export type ButtonSize = 'sm' | 'md' | 'lg';

/**
 * Props of {@link Button}. Mirrors the web SDK `ButtonProps` (`variant`,
 * `size`, `loading`, `disabled`, `fullWidth`, `leftIcon`, `rightIcon`).
 *
 * Platform divergences: the text goes in `label` (a string) instead of
 * `children`; `onClick` → `onPress` and the other `<button>` attributes
 * become `PressableProps`; `className` → `style`; `href`, `iconOnly` and
 * `pill` are not ported.
 */
export type ButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  /** Visible text, also the accessible name. */
  label: string;
  /** Look of the button. Default `'primary'`. */
  variant?: ButtonVariant;
  /** Padding step. Default `'md'`. */
  size?: ButtonSize;
  /**
   * Request in flight: shows a spinner over the content, blocks presses and
   * sets `accessibilityState.busy`. The label stays mounted (painted out),
   * so the width does not jump and the button keeps its accessible name.
   */
  loading?: boolean;
  /** Blocks presses and dims the button. */
  disabled?: boolean;
  /** Stretch across the parent's cross axis (`alignSelf: 'stretch'`). Default `false`. */
  fullWidth?: boolean;
  /** Node before the label, e.g. an `<Icon>`. */
  leftIcon?: ReactNode;
  /** Node after the label, e.g. a chevron. */
  rightIcon?: ReactNode;
  /** Style of the pressable container. */
  style?: StyleProp<ViewStyle>;
};

/**
 * The design system's action button: a `Pressable` with
 * `accessibilityRole="button"`, four variants, three sizes and a loading
 * state that keeps the layout.
 *
 * @example
 * <Button label="Salvar" loading={saving} onPress={save} />
 * <Button label="Excluir" variant="danger" leftIcon={<Icon name="trash" />} onPress={remove} />
 */
export function Button({
  label,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  onPress,
  style,
  ...rest
}: ButtonProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const inactive = Boolean(disabled) || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      aria-busy={loading || undefined}
      disabled={inactive}
      onPress={inactive ? undefined : onPress}
      style={({ pressed }) => [
        styles.base,
        styles[`size_${size}`],
        styles[`variant_${variant}`],
        fullWidth && styles.fullWidth,
        pressed && !inactive && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
      {...rest}>
      {loading ? (
        <View testID="tempest-button-spinner" aria-hidden style={styles.spinner}>
          <ActivityIndicator size="small" color={spinnerColor(theme, variant)} />
        </View>
      ) : null}
      <View style={[styles.content, loading && styles.hidden]}>
        {leftIcon}
        <Text style={[styles.label, styles[`label_${variant}`]]}>{label}</Text>
        {rightIcon}
      </View>
    </Pressable>
  );
}
