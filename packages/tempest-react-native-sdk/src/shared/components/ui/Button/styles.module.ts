import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

import type { ButtonVariant } from './index';

/**
 * Color of the loading spinner: the label color of the variant, so it reads
 * on the same fill as the text it covers.
 *
 * @param theme Active app theme.
 * @param variant Button variant.
 * @returns A color string for `ActivityIndicator`.
 */
export function spinnerColor(theme: AppTheme, variant: ButtonVariant): string {
  if (variant === 'secondary') return theme.colors.text;
  if (variant === 'ghost') return theme.colors.accent;
  return theme.colors.accentText;
}

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: 'transparent',
    },
    size_sm: {
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
    },
    size_md: {
      paddingVertical: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
    },
    size_lg: {
      paddingVertical: theme.spacing.lg,
      paddingHorizontal: theme.spacing.xl,
    },
    variant_primary: {
      backgroundColor: theme.colors.accent,
      ...theme.shadows.sm,
    },
    variant_secondary: {
      backgroundColor: theme.colors.surfaceSubtle,
      borderColor: theme.colors.border,
    },
    variant_ghost: {
      backgroundColor: 'transparent',
    },
    variant_danger: {
      backgroundColor: theme.colors.danger,
      borderColor: theme.colors.danger,
      ...theme.shadows.sm,
    },
    fullWidth: {
      alignSelf: 'stretch',
    },
    content: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
    },
    hidden: {
      opacity: 0,
    },
    spinner: {
      ...StyleSheet.absoluteFill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: {
      opacity: 0.85,
    },
    disabled: {
      opacity: 0.5,
    },
    label: {
      fontWeight: '600',
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    label_primary: {
      color: theme.colors.accentText,
    },
    label_secondary: {
      color: theme.colors.text,
    },
    label_ghost: {
      color: theme.colors.accent,
    },
    label_danger: {
      color: theme.colors.accentText,
    },
  });
}
