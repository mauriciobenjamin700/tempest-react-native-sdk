import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(_theme: AppTheme) {
  return StyleSheet.create({
    root: {
      alignSelf: 'flex-start',
    },
  });
}
