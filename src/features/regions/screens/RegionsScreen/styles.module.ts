import { Platform, StyleSheet } from 'react-native';

import { BOTTOM_TAB_INSET } from '@/core/constants/app';
import type { AppTheme } from '@/styles';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    layoutContent: {
      paddingTop:
        Platform.OS === 'web' ? theme.spacing.xxxl + theme.spacing.lg : theme.spacing.lg,
      paddingBottom: BOTTOM_TAB_INSET + theme.spacing.xl,
    },
    header: {
      gap: theme.spacing.xs,
    },
    list: {
      gap: theme.spacing.md,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.md,
    },
    info: {
      flex: 1,
      gap: 2,
    },
  });
}
