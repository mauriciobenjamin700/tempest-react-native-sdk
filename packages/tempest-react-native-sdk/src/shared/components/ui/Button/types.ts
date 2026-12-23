import type { ReactNode } from 'react';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';

/**
 * Look of a {@link Button}, the same eight as the web SDK: `primary` (solid
 * accent), `secondary` (neutral surface with border), `danger` (solid danger,
 * for destructive actions), `success` (solid success), `ghost` (transparent,
 * accent text), `soft` (primary tint), `outline` (primary border, transparent
 * fill) and `link` (text only, no horizontal padding, underlined while pressed).
 */
export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'danger'
  | 'success'
  | 'ghost'
  | 'soft'
  | 'outline'
  | 'link';

/**
 * Height step of a {@link Button}, the same five as the web SDK. `sm`, `md`
 * and `lg` keep their padding; `xs` uses the caption text and `xl` the body
 * text.
 */
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/**
 * Props of {@link Button}. Mirrors the web SDK `ButtonProps` (`variant`,
 * `size`, `loading`, `disabled`, `fullWidth`, `iconOnly`, `pill`, `href`,
 * `leftIcon`, `rightIcon`).
 *
 * Platform divergences: the text goes in `label` (a string) instead of
 * `children`; `onClick` → `onPress` and the other `<button>`/`<a>`
 * attributes become `PressableProps`; `className` → `style`; `target` and
 * `rel` do not exist, because the native `href` either pushes a route or
 * hands the URL to the system.
 */
export type ButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  /** Visible text and accessible name. With `iconOnly` it is not painted but still names the button, unless `aria-label`/`accessibilityLabel` is given. */
  label: string;
  /** Look of the button. Default `'primary'`. */
  variant?: ButtonVariant;
  /** Height step. Default `'md'`. */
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
  /**
   * Square button showing only the icons: the label is not painted and
   * becomes the accessible name (`aria-label` or `accessibilityLabel` win
   * over it). The `xs` and `sm` squares are smaller than 44 points, so they
   * get a `hitSlop` that brings the touch target to 44×44 without growing
   * the painted footprint.
   */
  iconOnly?: boolean;
  /** Fully rounded corners. Default `false`. */
  pill?: boolean;
  /**
   * Destination: the button gets `accessibilityRole="link"` and the press
   * navigates — an in-app route (`/perfil`) through Expo Router's
   * `router.push`, an `http:`, `https:`, `mailto:`, `tel:` or `sms:` URL
   * through `Linking.openURL`. `onPress` runs first and cancels the
   * navigation with `event.preventDefault()`. Any other scheme
   * (`javascript:`, an app deep link) or a protocol-relative URL renders the
   * button as a disabled link, like the web SDK.
   */
  href?: string;
  /** Node before the label, e.g. an `<Icon>`. React Native does not inherit text color: give the icon the variant's color. */
  leftIcon?: ReactNode;
  /** Node after the label, e.g. a chevron. */
  rightIcon?: ReactNode;
  /** Style of the pressable container. */
  style?: StyleProp<ViewStyle>;
};
