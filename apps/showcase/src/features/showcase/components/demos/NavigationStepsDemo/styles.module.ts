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
    controlsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    slide: {
      height: 160,
      alignItems: 'center',
      justifyContent: 'center',
    },
    accentTint: {
      backgroundColor: theme.colors.accentTint,
    },
    successTint: {
      backgroundColor: theme.colors.successTint,
    },
    warningTint: {
      backgroundColor: theme.colors.warningTint,
    },
  });
