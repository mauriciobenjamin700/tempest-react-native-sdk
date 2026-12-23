import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    fullWidth: {
      alignSelf: 'stretch',
    },
    iconOnly: {
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: 'transparent',
    },
    size_sm: { width: 32, height: 32 },
    size_md: { width: 40, height: 40 },
    size_lg: { width: 48, height: 48 },
    variant_primary: {
      backgroundColor: theme.colors.accent,
    },
    variant_secondary: {
      backgroundColor: theme.colors.surfaceSubtle,
      borderColor: theme.colors.border,
    },
    variant_ghost: {
      backgroundColor: 'transparent',
    },
    variant_danger: {
      backgroundColor: theme.colors.danger,
    },
    pressed: {
      opacity: 0.85,
    },
  });
}
