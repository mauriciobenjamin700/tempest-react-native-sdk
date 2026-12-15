import { StyleSheet } from 'react-native';

import type { AppTheme } from '@/styles';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    stack: {
      gap: theme.spacing.lg,
    },
    controlGroup: {
      gap: theme.spacing.sm,
    },
    cell: {
      padding: theme.spacing.md,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surfaceSubtle,
    },
    highlight: {
      borderWidth: 1,
      borderColor: theme.colors.accent,
      borderRadius: theme.radius.md,
      padding: theme.spacing.xs,
    },
  });
