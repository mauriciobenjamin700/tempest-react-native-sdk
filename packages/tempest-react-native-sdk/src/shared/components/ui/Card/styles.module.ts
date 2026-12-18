import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    base: {
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    variant_elevated: {
      backgroundColor: theme.colors.surface,
      ...theme.shadows.sm,
    },
    variant_subtle: {
      backgroundColor: theme.colors.surfaceSubtle,
      borderColor: 'transparent',
    },
    variant_outlined: {
      backgroundColor: theme.colors.surface,
    },
    padding_none: {
      padding: 0,
    },
    padding_sm: {
      padding: theme.spacing.md,
    },
    padding_md: {
      padding: theme.spacing.lg,
    },
    padding_lg: {
      padding: theme.spacing.xl,
    },
  });
}
