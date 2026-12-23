import { type Insets, StyleSheet, type TextStyle } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

import type { ButtonSize, ButtonVariant } from './types';

/** Smallest touch target, in points, an icon-only button is given through `hitSlop`. */
const MIN_HIT_TARGET = 44;

/** Width of the border every variant draws (transparent when the variant has none). */
const BORDER_WIDTH = 1;

/**
 * Padding and text of one size step.
 *
 * `sm`, `md` and `lg` are the values the button had before `xs` and `xl`
 * existed; the new steps extend the same spacing scale downwards and upwards.
 */
function sizeMetrics(theme: AppTheme, size: ButtonSize) {
  const { spacing, typography } = theme;
  const table = {
    xs: { py: spacing.xs, px: spacing.sm, text: typography.caption },
    sm: { py: spacing.sm, px: spacing.md, text: typography.small },
    md: { py: spacing.md, px: spacing.lg, text: typography.small },
    lg: { py: spacing.lg, px: spacing.xl, text: typography.small },
    xl: { py: spacing.lg + spacing.xs, px: spacing.xxl, text: typography.default },
  } as const;
  return table[size];
}

/**
 * Side of the square an `iconOnly` button paints: the height a text button of
 * the same size has (vertical padding, label line height and border), so a
 * row mixing both lines up.
 *
 * @param theme Active app theme.
 * @param size Button size.
 * @returns The side, in points.
 */
export function iconOnlySide(theme: AppTheme, size: ButtonSize): number {
  const { py, text } = sizeMetrics(theme, size);
  return py * 2 + text.lineHeight + BORDER_WIDTH * 2;
}

/**
 * `hitSlop` that grows an `iconOnly` square to a 44×44 touch target, or
 * `undefined` when the square is already that big.
 *
 * @param theme Active app theme.
 * @param size Button size.
 * @returns The same slop on every side, or `undefined`.
 */
export function iconOnlyHitSlop(theme: AppTheme, size: ButtonSize): Insets | undefined {
  const missing = MIN_HIT_TARGET - iconOnlySide(theme, size);
  if (missing <= 0) return undefined;
  const slop = Math.ceil(missing / 2);
  return { top: slop, bottom: slop, left: slop, right: slop };
}

/**
 * Color of the label, the spinner and of an icon that should match them, for
 * a variant in its resting state.
 *
 * Filled variants read their `*Solid` / `*OnSolid` pair (`primary`, `danger`,
 * `success`), so the label clears WCAG AA (4.5:1) over the fill in both
 * schemes; in the dark scheme that ink is near-black, like the web SDK's
 * `--tempest-primary-foreground` and `--tempest-danger-on-solid`.
 *
 * @param theme Active app theme.
 * @param variant Button variant.
 * @returns A color string.
 */
export function buttonForegroundColor(theme: AppTheme, variant: ButtonVariant): string {
  const { colors } = theme;
  const table: Record<ButtonVariant, string> = {
    primary: colors.primaryOnSolid,
    secondary: colors.text,
    danger: colors.dangerOnSolid,
    success: colors.successOnSolid,
    ghost: colors.accent,
    soft: colors.primaryOnSoft,
    outline: colors.primary,
    link: colors.primary,
  };
  return table[variant];
}

/**
 * Label style for a variant while the button is pressed, or `undefined` when
 * the press only dims it. `outline` tints its background on press, so the
 * text moves to `primaryOnSoft` (the primary color on its own tint is under
 * 4.5:1); `link` darkens and underlines, like the web hover.
 *
 * @param theme Active app theme.
 * @param variant Button variant.
 * @returns A text style, or `undefined`.
 */
export function pressedLabelStyle(theme: AppTheme, variant: ButtonVariant): TextStyle | undefined {
  if (variant === 'outline') return { color: theme.colors.primaryOnSoft };
  if (variant === 'link') return { color: theme.colors.primaryHover, textDecorationLine: 'underline' };
  return undefined;
}

function sizeStyles(theme: AppTheme, size: ButtonSize) {
  const { py, px, text } = sizeMetrics(theme, size);
  const side = iconOnlySide(theme, size);
  return {
    box: { paddingVertical: py, paddingHorizontal: px },
    label: { fontSize: text.fontSize, lineHeight: text.lineHeight },
    square: { width: side, height: side, paddingVertical: 0, paddingHorizontal: 0 },
  };
}

export function createStyles(theme: AppTheme) {
  const { colors } = theme;
  const sizes = {
    xs: sizeStyles(theme, 'xs'),
    sm: sizeStyles(theme, 'sm'),
    md: sizeStyles(theme, 'md'),
    lg: sizeStyles(theme, 'lg'),
    xl: sizeStyles(theme, 'xl'),
  };
  return StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      borderRadius: theme.radius.md,
      borderWidth: BORDER_WIDTH,
      borderColor: 'transparent',
    },
    size_xs: sizes.xs.box,
    size_sm: sizes.sm.box,
    size_md: sizes.md.box,
    size_lg: sizes.lg.box,
    size_xl: sizes.xl.box,
    square_xs: sizes.xs.square,
    square_sm: sizes.sm.square,
    square_md: sizes.md.square,
    square_lg: sizes.lg.square,
    square_xl: sizes.xl.square,
    labelSize_xs: sizes.xs.label,
    labelSize_sm: sizes.sm.label,
    labelSize_md: sizes.md.label,
    labelSize_lg: sizes.lg.label,
    labelSize_xl: sizes.xl.label,
    variant_primary: { backgroundColor: colors.primarySolid, ...theme.shadows.sm },
    variant_secondary: { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
    variant_ghost: { backgroundColor: 'transparent' },
    variant_danger: { backgroundColor: colors.dangerSolid, borderColor: colors.dangerSolid, ...theme.shadows.sm },
    variant_success: { backgroundColor: colors.successSolid, borderColor: colors.successSolid, ...theme.shadows.sm },
    variant_soft: { backgroundColor: colors.primarySoft },
    variant_outline: { backgroundColor: 'transparent', borderColor: colors.primary },
    variant_link: { backgroundColor: 'transparent', paddingHorizontal: 0, borderRadius: theme.radius.sm },
    pressed_outline: { backgroundColor: colors.primarySoft },
    pill: { borderRadius: theme.radius.full },
    fullWidth: { alignSelf: 'stretch' },
    content: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
    },
    hidden: { opacity: 0 },
    spinner: {
      ...StyleSheet.absoluteFill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: { opacity: 0.85 },
    disabled: { opacity: 0.5 },
    label: { fontWeight: '600' },
  });
}
