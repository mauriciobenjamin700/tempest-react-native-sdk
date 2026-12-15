import { StyleSheet } from 'react-native';

import type { AppTheme } from '@/styles';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    root: {
      gap: theme.spacing.sm,
      padding: theme.spacing.md,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    months: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.lg,
    },
    month: {
      flexGrow: 1,
      flexBasis: 260,
      gap: theme.spacing.sm,
    },
    title: {
      ...theme.typography.smallBold,
      color: theme.colors.text,
      textAlign: 'center',
      textTransform: 'capitalize',
    },
  });
}
