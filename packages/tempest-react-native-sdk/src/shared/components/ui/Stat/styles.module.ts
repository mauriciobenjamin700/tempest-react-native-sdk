import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    stat: {
      gap: theme.spacing.xs,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    icon: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    label: {
      ...theme.typography.small,
      color: theme.colors.textSecondary,
      flexShrink: 1,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'baseline',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
    value: {
      ...theme.typography.subtitle,
      color: theme.colors.text,
    },
    delta: {
      ...theme.typography.caption,
      fontWeight: '600',
      color: theme.colors.textMuted,
    },
    delta_positive: {
      color: theme.colors.success,
    },
    delta_negative: {
      color: theme.colors.danger,
    },
    delta_neutral: {
      color: theme.colors.textSecondary,
    },
    hint: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
    },
  });
}
