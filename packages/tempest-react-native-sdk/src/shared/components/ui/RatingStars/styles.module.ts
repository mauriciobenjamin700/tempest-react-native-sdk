import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: theme.spacing.xs / 2,
    },
    star: {
      padding: theme.spacing.xs / 2,
      borderRadius: theme.radius.sm,
    },
    pressed: {
      transform: [{ scale: 1.1 }],
    },
    disabled: {
      opacity: 0.55,
    },
  });
}
