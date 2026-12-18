import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      flexDirection: 'row',
      alignItems: 'flex-start',
    },
    column: {
      flex: 1,
      minWidth: 0,
    },
    text: {
      color: theme.colors.text,
      fontSize: theme.typography.default.fontSize,
      lineHeight: theme.typography.default.lineHeight,
    },
  });
}
