import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      width: '100%',
      maxWidth: 360,
      minHeight: 40,
      paddingHorizontal: theme.spacing.md,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.full,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    fullWidth: {
      maxWidth: undefined,
    },
    focused: {
      borderColor: theme.colors.accent,
    },
    input: {
      flex: 1,
      color: theme.colors.text,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
      paddingVertical: theme.spacing.sm,
    },
    clear: {
      padding: theme.spacing.xs,
      borderRadius: theme.radius.full,
    },
    clearPressed: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
  });
}
