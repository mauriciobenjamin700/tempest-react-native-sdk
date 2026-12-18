import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    content: {
      gap: theme.spacing.md,
      padding: theme.spacing.lg,
    },
    fill: {
      flex: 1,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.sm,
    },
    headerText: {
      flex: 1,
      gap: theme.spacing.xs,
    },
  });
}
