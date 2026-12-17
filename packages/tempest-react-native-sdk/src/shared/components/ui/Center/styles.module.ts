import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    axis_both: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    axis_horizontal: {
      alignItems: 'center',
    },
    axis_vertical: {
      justifyContent: 'center',
    },
    fullWidth: {
      width: '100%',
    },
    text: {
      color: theme.colors.text,
    },
  });
}
