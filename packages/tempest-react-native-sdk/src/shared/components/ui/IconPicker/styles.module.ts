import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    container: {
      gap: theme.spacing.sm,
    },
    preview: {
      width: 24,
      height: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    suggestions: {
      gap: theme.spacing.xs,
      paddingVertical: theme.spacing.xs,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      paddingVertical: theme.spacing.xs,
      paddingHorizontal: theme.spacing.sm,
      borderRadius: theme.radius.full,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    chipSelected: {
      borderColor: theme.colors.accent,
      backgroundColor: theme.colors.accentTint,
    },
    chipLabel: {
      color: theme.colors.textSecondary,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
    chipLabelSelected: {
      color: theme.colors.accent,
      fontWeight: '600',
    },
  });
}
