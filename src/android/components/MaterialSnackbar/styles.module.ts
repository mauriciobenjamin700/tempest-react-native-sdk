import { StyleSheet } from 'react-native';

import type { AppTheme } from '@/styles';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    root: {
      flex: 1,
    },
    host: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: theme.spacing.lg,
    },
  });
}
