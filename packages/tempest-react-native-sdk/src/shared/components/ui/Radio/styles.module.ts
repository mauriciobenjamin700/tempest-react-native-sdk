import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    group: {
      flexDirection: 'column',
      gap: theme.spacing.sm,
    },
    horizontal: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.lg,
    },
    wrapper: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.sm,
    },
    disabled: {
      opacity: 0.55,
    },
    circle: {
      width: 20,
      height: 20,
      marginTop: 2,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.full,
      borderWidth: 1.5,
      borderColor: theme.colors.textMuted,
      backgroundColor: theme.colors.surface,
    },
    circleChecked: {
      borderColor: theme.colors.accent,
    },
    dot: {
      width: 10,
      height: 10,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.accent,
    },
  });
}
