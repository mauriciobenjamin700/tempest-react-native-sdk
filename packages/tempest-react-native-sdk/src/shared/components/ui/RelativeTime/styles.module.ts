import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    text: {
      ...theme.typography.small,
      color: theme.colors.textSecondary,
    },
  });
}
