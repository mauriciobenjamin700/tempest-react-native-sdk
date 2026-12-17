import { StyleSheet } from 'react-native';

import type { AppTheme } from 'tempest-react-native-sdk';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    stage: {
      gap: theme.spacing.md,
      minHeight: 220,
    },
    row: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
  });
