import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      gap: theme.spacing.xs,
    },
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      paddingLeft: theme.spacing.md,
      paddingRight: theme.spacing.xs,
    },
    size_sm: {
      minHeight: 36,
    },
    size_md: {
      minHeight: 46,
    },
    size_lg: {
      minHeight: 54,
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
    input: {
      flex: 1,
      color: theme.colors.text,
      paddingVertical: theme.spacing.sm,
    },
    text_sm: {
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
    text_md: {
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    text_lg: {
      fontSize: theme.typography.default.fontSize,
      lineHeight: theme.typography.default.lineHeight,
    },
    toggle: {
      padding: theme.spacing.sm,
      borderRadius: theme.radius.sm,
    },
    togglePressed: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    helper: {
      color: theme.colors.textMuted,
      marginLeft: 2,
    },
    strength: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    strengthTrack: {
      flex: 1,
      height: 4,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.surfaceSubtle,
      overflow: 'hidden',
    },
    strengthFill: {
      height: '100%',
      borderRadius: theme.radius.full,
    },
    level_0: {
      backgroundColor: theme.colors.danger,
    },
    level_1: {
      backgroundColor: theme.colors.danger,
    },
    level_2: {
      backgroundColor: theme.colors.warning,
    },
    level_3: {
      backgroundColor: theme.colors.success,
    },
    level_4: {
      backgroundColor: theme.colors.success,
    },
    strengthLabel: {
      color: theme.colors.textSecondary,
    },
  });
}
