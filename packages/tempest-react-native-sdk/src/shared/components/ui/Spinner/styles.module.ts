import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    ring: {
      borderRadius: theme.radius.full,
      borderColor: theme.colors.surfaceSubtle,
      borderTopColor: theme.colors.accent,
      flexShrink: 0,
    },
    size_xs: {
      width: 10,
      height: 10,
      borderWidth: 1.5,
    },
    size_sm: {
      width: 14,
      height: 14,
      borderWidth: 2,
    },
    size_md: {
      width: 20,
      height: 20,
      borderWidth: 2,
    },
    size_lg: {
      width: 32,
      height: 32,
      borderWidth: 3,
    },
    size_xl: {
      width: 48,
      height: 48,
      borderWidth: 4,
    },
    wrap: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.md,
    },
    overlay: {
      ...StyleSheet.absoluteFill,
    },
    caption: {
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
      color: theme.colors.textMuted,
      textAlign: 'center',
    },
  });
}
