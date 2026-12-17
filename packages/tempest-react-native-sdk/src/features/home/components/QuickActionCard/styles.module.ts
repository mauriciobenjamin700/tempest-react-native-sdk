import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    pressable: {
      flexGrow: 1,
      flexBasis: '46%',
      minWidth: 148,
    },
    card: {
      gap: theme.spacing.md,
      minHeight: 112,
      justifyContent: 'space-between',
    },
    cardPressed: {
      opacity: 0.9,
      borderColor: theme.colors.accent,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
    },
    iconContainer: {
      width: 36,
      height: 36,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.accentTint,
      alignItems: 'center',
      justifyContent: 'center',
    },
    textBlock: {
      gap: theme.spacing.xs,
    },
  });
}
