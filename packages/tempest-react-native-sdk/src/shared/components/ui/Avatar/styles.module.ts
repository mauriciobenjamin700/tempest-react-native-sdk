import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    base: {
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.accentTint,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    size_sm: {
      width: 32,
      height: 32,
    },
    size_md: {
      width: 44,
      height: 44,
    },
    size_lg: {
      width: 64,
      height: 64,
    },
    image: {
      width: '100%',
      height: '100%',
    },
    initials: {
      color: theme.colors.accent,
      fontWeight: '700',
    },
    initials_sm: {
      fontSize: 12,
      lineHeight: 16,
    },
    initials_md: {
      fontSize: 16,
      lineHeight: 20,
    },
    initials_lg: {
      fontSize: 22,
      lineHeight: 28,
    },
  });
}
