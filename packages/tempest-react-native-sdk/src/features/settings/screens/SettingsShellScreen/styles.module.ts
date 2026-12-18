import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    layoutContent: {
      paddingTop: theme.spacing.lg,
      paddingBottom: theme.spacing.xl,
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
