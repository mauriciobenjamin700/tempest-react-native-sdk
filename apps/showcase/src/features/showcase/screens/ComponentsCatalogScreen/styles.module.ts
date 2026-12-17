import { StyleSheet } from 'react-native';

import type { AppTheme } from 'tempest-react-native-sdk';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    desktopShell: {
      flex: 1,
      minHeight: 0,
      flexDirection: 'row',
      backgroundColor: theme.colors.background,
    },
    desktopMain: {
      flex: 1,
      minHeight: 0,
    },
    desktopContent: {
      padding: theme.spacing.xxl,
      alignItems: 'center',
    },
    mobileStack: {
      gap: theme.spacing.lg,
    },
    mobileHeader: {
      gap: theme.spacing.xs,
    },
    mobileTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
    },
  });
