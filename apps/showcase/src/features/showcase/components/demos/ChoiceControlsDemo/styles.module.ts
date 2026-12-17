import { StyleSheet } from 'react-native';

import type { AppTheme } from 'tempest-react-native-sdk';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    previewStack: {
      gap: theme.spacing.lg,
    },
    sectionBlock: {
      gap: theme.spacing.sm,
    },
    nested: {
      gap: theme.spacing.sm,
      paddingLeft: theme.spacing.xl,
    },
    controlsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
  });
