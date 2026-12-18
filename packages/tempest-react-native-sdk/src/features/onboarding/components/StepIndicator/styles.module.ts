import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.border,
    },
    dotActive: {
      width: 24,
      backgroundColor: theme.colors.accent,
    },
    dotPressed: {
      opacity: 0.75,
    },
  });
}
