import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      gap: theme.spacing.xs,
    },
    cells: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
    cell: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.sm,
      borderWidth: 1,
      borderColor: theme.colors.border,
      color: theme.colors.text,
      textAlign: 'center',
      padding: 0,
      fontWeight: '600',
    },
    cell_sm: {
      width: 36,
      height: 40,
      fontSize: theme.typography.small.fontSize,
    },
    cell_md: {
      width: 44,
      height: 48,
      fontSize: theme.typography.heading.fontSize,
    },
    cell_lg: {
      width: 52,
      height: 56,
      fontSize: theme.typography.subtitle.fontSize,
    },
    cellError: {
      borderColor: theme.colors.danger,
    },
    cellDisabled: {
      opacity: 0.6,
    },
    helper: {
      color: theme.colors.textMuted,
      marginLeft: 2,
    },
  });
}
