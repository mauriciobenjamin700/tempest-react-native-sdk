import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    box: {
      width: '100%',
      position: 'relative',
      overflow: 'hidden',
    },
    fill: {
      ...StyleSheet.absoluteFill,
    },
    child: {
      width: '100%',
      height: '100%',
    },
    text: {
      color: theme.colors.text,
    },
  });
}
