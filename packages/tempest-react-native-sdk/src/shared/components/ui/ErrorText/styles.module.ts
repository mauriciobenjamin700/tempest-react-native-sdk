import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    text: {
      color: theme.colors.danger,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
      fontWeight: theme.typography.caption.fontWeight,
      marginLeft: 2,
    },
  });
}
