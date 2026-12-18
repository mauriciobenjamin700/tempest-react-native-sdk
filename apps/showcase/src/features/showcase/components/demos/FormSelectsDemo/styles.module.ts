import { StyleSheet } from 'react-native';

import type { AppTheme } from 'tempest-react-native-sdk';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    previewStack: {
      gap: theme.spacing.lg,
    },
    block: {
      gap: theme.spacing.xs,
    },
    controls: {
      gap: theme.spacing.sm,
    },
    controlsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
  });
