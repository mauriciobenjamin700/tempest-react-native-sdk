import { StyleSheet, type ViewStyle } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

import type { ToastVariant } from './context';

/**
 * Accent color of a toast variant. `info` maps to the theme accent because
 * the palette has no info token; `error` and its alias `danger` map to `danger`.
 */
export function toastToneColor(theme: AppTheme, variant: ToastVariant): string {
  switch (variant) {
    case 'success':
      return theme.colors.success;
    case 'warning':
      return theme.colors.warning;
    case 'error':
    case 'danger':
      return theme.colors.danger;
    case 'info':
      return theme.colors.accent;
  }
}

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    stack: {
      gap: theme.spacing.sm,
      pointerEvents: 'box-none',
    },
    webStack: {
      position: 'fixed' as ViewStyle['position'],
      zIndex: 10001,
    },
    toast: {
      width: '100%',
      maxWidth: 420,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.md,
      paddingVertical: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderLeftWidth: 4,
      borderColor: theme.colors.border,
      ...theme.shadows.md,
    },
    withoutAccent: {
      borderLeftWidth: 1,
      borderLeftColor: theme.colors.border,
    },
    withIcon: {
      alignItems: 'center',
    },
    leading: {
      maxWidth: 32,
      maxHeight: 32,
      overflow: 'hidden',
      pointerEvents: 'none',
    },
    content: {
      flex: 1,
      gap: 2,
    },
    contentCenter: {
      alignItems: 'center',
    },
    title: {
      color: theme.colors.text,
      fontSize: theme.typography.smallBold.fontSize,
      lineHeight: theme.typography.smallBold.lineHeight,
      fontWeight: theme.typography.smallBold.fontWeight,
    },
    description: {
      color: theme.colors.textSecondary,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    textCenter: {
      textAlign: 'center',
    },
  });
}
