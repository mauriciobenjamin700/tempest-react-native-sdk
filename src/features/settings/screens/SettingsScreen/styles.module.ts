import { Platform, StyleSheet } from 'react-native';

import { BOTTOM_TAB_INSET } from '@/core/constants/app';
import type { AppTheme } from '@/styles';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    layoutContent: {
      paddingTop:
        Platform.OS === 'web' ? theme.spacing.xxxl + theme.spacing.lg : theme.spacing.lg,
      paddingBottom: BOTTOM_TAB_INSET + theme.spacing.xl,
      gap: theme.spacing.xl,
    },
    header: {
      gap: theme.spacing.xs,
    },
    themePickerContainer: {
      padding: theme.spacing.lg,
      gap: theme.spacing.md,
    },
    footerNote: {
      textAlign: 'center',
      paddingTop: theme.spacing.xs,
    },
  });
}
