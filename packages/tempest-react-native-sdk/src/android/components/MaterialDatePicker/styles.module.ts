import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      gap: theme.spacing.xs,
    },
    host: {
      alignSelf: 'stretch',
    },
    helper: {
      color: theme.colors.textMuted,
    },
    disabled: {
      opacity: 0.6,
    },
  });
}
