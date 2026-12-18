import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    money: {
      ...theme.typography.default,
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
    },
  });
}
