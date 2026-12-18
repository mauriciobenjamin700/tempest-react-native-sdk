import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    checkout: {
      gap: theme.spacing.lg,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      alignItems: 'stretch',
    },
    amount: {
      ...theme.typography.title,
      color: theme.colors.text,
      textAlign: 'center',
    },
    state: {
      gap: theme.spacing.xs,
    },
    title: {
      ...theme.typography.smallBold,
      color: theme.colors.text,
      textAlign: 'center',
    },
    description: {
      ...theme.typography.small,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    timer: {
      ...theme.typography.small,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    timerValue: {
      ...theme.typography.smallBold,
      color: theme.colors.text,
    },
    symbol: {
      alignSelf: 'center',
      padding: theme.spacing.sm,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surfaceSubtle,
    },
    hint: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
      textAlign: 'center',
    },
    footer: {
      gap: theme.spacing.sm,
      alignItems: 'stretch',
    },
    copy: {
      gap: theme.spacing.sm,
    },
    code: {
      ...theme.typography.caption,
      fontFamily: theme.fonts.mono,
      color: theme.colors.text,
      padding: theme.spacing.md,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.surfaceSubtle,
    },
  });
}
