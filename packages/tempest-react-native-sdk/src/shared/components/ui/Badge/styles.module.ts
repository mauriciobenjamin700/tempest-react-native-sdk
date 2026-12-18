import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    base: {
      alignSelf: 'flex-start',
      borderRadius: theme.radius.full,
      paddingVertical: theme.spacing.xs,
      paddingHorizontal: theme.spacing.md,
    },
    tone_neutral: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    tone_accent: {
      backgroundColor: theme.colors.accentTint,
    },
    tone_success: {
      backgroundColor: theme.colors.successTint,
    },
    tone_warning: {
      backgroundColor: theme.colors.warningTint,
    },
    tone_danger: {
      backgroundColor: theme.colors.dangerTint,
    },
    label: {
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
      fontWeight: '600',
    },
    label_neutral: {
      color: theme.colors.textSecondary,
    },
    label_accent: {
      color: theme.colors.accent,
    },
    label_success: {
      color: theme.colors.success,
    },
    label_warning: {
      color: theme.colors.warning,
    },
    label_danger: {
      color: theme.colors.danger,
    },
  });
}
