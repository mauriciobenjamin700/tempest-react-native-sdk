import { StyleSheet } from 'react-native';

import type { AppTheme } from '@/styles';

export function createStyles(_theme: AppTheme) {
  return StyleSheet.create({
    container: {
      flex: 1,
    },
  });
}
