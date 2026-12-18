import { StyleSheet } from 'react-native';

import type { AppTheme } from 'tempest-react-native-sdk';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    stack: {
      gap: theme.spacing.lg,
    },
    section: {
      gap: theme.spacing.sm,
    },
    actionsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
  });
