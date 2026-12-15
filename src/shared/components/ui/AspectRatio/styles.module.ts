import { StyleSheet } from 'react-native';

import type { AppTheme } from '@/styles';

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
    text: {
      color: theme.colors.text,
    },
  });
}
