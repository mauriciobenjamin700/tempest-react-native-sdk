import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../styles/theme';

/** Creates themed layout styles for `NotFoundPage`. */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    pathText: {
      fontFamily: theme.fonts.mono,
      textAlign: 'center',
    },
  });
}
