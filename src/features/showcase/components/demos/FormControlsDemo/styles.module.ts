import { StyleSheet } from 'react-native';

import type { AppTheme } from '@/styles';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    previewStack: {
      gap: theme.spacing.lg,
    },
    sectionBlock: {
      gap: theme.spacing.xs,
    },
    controlsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
  });
