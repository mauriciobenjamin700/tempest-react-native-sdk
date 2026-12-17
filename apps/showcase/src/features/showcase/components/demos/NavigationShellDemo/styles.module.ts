import { StyleSheet } from 'react-native';

import type { AppTheme } from 'tempest-react-native-sdk';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    stack: {
      gap: theme.spacing.lg,
    },
    controlGroup: {
      gap: theme.spacing.sm,
    },
    frame: {
      height: 360,
      overflow: 'hidden',
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    railRow: {
      height: 260,
      flexDirection: 'row',
      overflow: 'hidden',
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    railContent: {
      flex: 1,
      padding: theme.spacing.lg,
      justifyContent: 'center',
    },
  });
