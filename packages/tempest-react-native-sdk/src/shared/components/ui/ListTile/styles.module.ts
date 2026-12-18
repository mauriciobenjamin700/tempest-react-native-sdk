import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.md,
      minHeight: 56,
    },
    rowPressed: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    disabled: {
      opacity: 0.5,
    },
    leftSlot: {
      width: 34,
      height: 34,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.surfaceSubtle,
      alignItems: 'center',
      justifyContent: 'center',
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
      fontSize: 18,
      lineHeight: 20,
      fontWeight: '600',
    },
  });
}
