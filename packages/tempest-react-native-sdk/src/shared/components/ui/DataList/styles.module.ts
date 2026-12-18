import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    list: {
      gap: theme.spacing.sm,
    },
    item: {
      minWidth: 0,
    },
    text: {
      color: theme.colors.text,
      fontSize: theme.typography.default.fontSize,
      lineHeight: theme.typography.default.lineHeight,
    },
  });
}
