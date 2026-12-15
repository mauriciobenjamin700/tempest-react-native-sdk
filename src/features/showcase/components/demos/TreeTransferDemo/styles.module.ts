import { StyleSheet } from 'react-native';

import type { AppTheme } from '@/styles';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    stack: {
      gap: theme.spacing.xl,
    },
    controlGroup: {
      gap: theme.spacing.sm,
    },
  });
