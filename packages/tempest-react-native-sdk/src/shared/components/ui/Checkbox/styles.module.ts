import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.sm,
    },
    disabled: {
      opacity: 0.55,
    },
    box: {
      width: 20,
      height: 20,
      marginTop: 2,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.sm / 2,
      borderWidth: 1.5,
      borderColor: theme.colors.textMuted,
      backgroundColor: theme.colors.surface,
    },
    boxActive: {
      backgroundColor: theme.colors.primarySolid,
      borderColor: theme.colors.primarySolid,
    },
    check: {
      width: 6,
      height: 11,
      marginTop: -2,
      borderRightWidth: 2,
      borderBottomWidth: 2,
      borderColor: theme.colors.primaryOnSolid,
      transform: [{ rotate: '45deg' }],
    },
    dash: {
      width: 10,
      height: 2,
      borderRadius: 1,
      backgroundColor: theme.colors.primaryOnSolid,
    },
  });
}
