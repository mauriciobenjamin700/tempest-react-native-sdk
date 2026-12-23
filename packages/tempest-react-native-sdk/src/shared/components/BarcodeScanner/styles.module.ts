import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    scanner: {
      gap: theme.spacing.sm,
    },
    viewport: {
      width: '100%',
      minHeight: 0,
    },
    overlay: {
      flex: 1,
      alignItems: 'flex-end',
      padding: theme.spacing.sm,
    },
    torch: {
      width: 40,
      height: 40,
      borderRadius: theme.radius.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    torchOn: {
      backgroundColor: theme.colors.primarySolid,
      borderColor: theme.colors.primarySolid,
    },
    pressed: {
      opacity: 0.85,
    },
    status: {
      color: theme.colors.textSecondary,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
  });
}
