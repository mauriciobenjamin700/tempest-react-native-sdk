import { StyleSheet, type ViewStyle } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

import type { ToastVariant } from './context';

/**
 * Accent border color of a toast variant: the `<status>Solid` token, like the
 * web SDK `Toast` (`--tempest-<status>-solid`). `error` is the alias of
 * `danger`. The border is a non-text indicator, measured at 3:1 or more
 * against `surface`; the old `info` value (`accent`) fell to 2.37:1 on the
 * `slate` preset in dark.
 */
export function toastToneColor(theme: AppTheme, variant: ToastVariant): string {
  switch (variant) {
    case 'success':
      return theme.colors.successSolid;
    case 'warning':
      return theme.colors.warningSolid;
    case 'error':
    case 'danger':
      return theme.colors.dangerSolid;
    case 'info':
      return theme.colors.infoSolid;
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
