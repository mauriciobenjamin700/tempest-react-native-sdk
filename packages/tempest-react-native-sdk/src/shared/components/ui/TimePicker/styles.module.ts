import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      gap: theme.spacing.xs,
    },
    disabled: {
      opacity: 0.5,
    },
    label: {
      ...theme.typography.smallBold,
      color: theme.colors.text,
    },
    columns: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      height: 200,
      padding: theme.spacing.xs,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    column: {
      flex: 1,
    },
    columnContent: {
      gap: 2,
    },
    cell: {
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.radius.sm,
      alignItems: 'center',
    },
    cellPressed: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    cellActive: {
      backgroundColor: theme.colors.accent,
    },
    cellText: {
      ...theme.typography.default,
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
    },
    cellTextActive: {
      color: theme.colors.accentText,
      fontWeight: '600',
    },
    helper: {
      ...theme.typography.caption,
      color: theme.colors.textSecondary,
    },
  });
}
