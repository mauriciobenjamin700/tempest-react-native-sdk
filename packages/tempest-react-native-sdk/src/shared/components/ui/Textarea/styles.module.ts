import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      gap: theme.spacing.xs,
    },
    field: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
      color: theme.colors.text,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    fieldFocused: {
      borderColor: theme.colors.accent,
    },
    fieldError: {
      borderColor: theme.colors.danger,
    },
    fieldDisabled: {
      opacity: 0.6,
    },
    helper: {
      color: theme.colors.textMuted,
      marginLeft: 2,
    },
  });
}
