import { StyleSheet } from 'react-native';

import type { AppTheme } from '@/styles';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    danger: {
      backgroundColor: theme.colors.danger,
      borderColor: theme.colors.danger,
    },
  });
}
