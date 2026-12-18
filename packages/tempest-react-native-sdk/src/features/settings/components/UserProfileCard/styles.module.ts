import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    card: {
      overflow: 'hidden',
    },
    content: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: theme.spacing.lg,
      gap: theme.spacing.md,
    },
    pressed: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    textGroup: {
      flex: 1,
      gap: 2,
    },
    trailing: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    chevron: {
      fontSize: 20,
      lineHeight: 22,
    },
  });
}
