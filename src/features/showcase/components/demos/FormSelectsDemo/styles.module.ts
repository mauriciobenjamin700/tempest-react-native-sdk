import { StyleSheet } from 'react-native';

import type { AppTheme } from '@/styles';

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
