import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      gap: theme.spacing.sm,
    },
    summary: {
      ...theme.typography.small,
      color: theme.colors.textSecondary,
    },
    controls: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    numbers: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    numbersScroll: {
      flexShrink: 1,
    },
    page: {
      minWidth: 36,
      height: 36,
      paddingHorizontal: theme.spacing.sm,
      borderRadius: theme.radius.sm,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pageActive: {
      backgroundColor: theme.colors.primarySolid,
      borderColor: theme.colors.primarySolid,
    },
    pagePressed: {
      opacity: 0.7,
    },
    pageDisabled: {
      opacity: 0.4,
    },
    pageText: {
      ...theme.typography.small,
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
    },
    pageTextActive: {
      color: theme.colors.primaryOnSolid,
      fontWeight: '600',
    },
    ellipsis: {
      ...theme.typography.small,
      color: theme.colors.textMuted,
      paddingHorizontal: theme.spacing.xs,
    },
    sizes: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.xs,
    },
  });
}
