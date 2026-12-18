import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    line: {
      height: StyleSheet.hairlineWidth,
      width: '100%',
      backgroundColor: theme.colors.border,
    },
    spacing_none: {
      marginVertical: 0,
    },
    spacing_sm: {
      marginVertical: theme.spacing.sm,
    },
    spacing_md: {
      marginVertical: theme.spacing.md,
    },
    spacing_lg: {
      marginVertical: theme.spacing.lg,
    },
  });
}
