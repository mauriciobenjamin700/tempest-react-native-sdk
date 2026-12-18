import { StyleSheet } from 'react-native';

import type { AppTheme } from 'tempest-react-native-sdk';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    stack: {
      gap: theme.spacing.lg,
    },
    row: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    contextArea: {
      padding: theme.spacing.lg,
      borderRadius: theme.radius.md,
      borderWidth: 1,
            borderColor: theme.colors.border,
      backgroundColor: theme.colors.surfaceSubtle,
    },
  });
