import { StyleSheet } from 'react-native';

import type { AppTheme } from 'tempest-react-native-sdk';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    stack: {
      gap: theme.spacing.lg,
    },
    statRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.md,
    },
    stat: {
      flexGrow: 1,
      flexBasis: 160,
    },
    statValue: {
      ...theme.typography.subtitle,
    },
    row: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    controlGroup: {
      gap: theme.spacing.xs,
    },
  });
