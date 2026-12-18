import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    header: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      gap: theme.spacing.md,
    },
    center: {
      flexDirection: 'column',
      alignItems: 'center',
    },
    text: {
      flexShrink: 1,
      gap: theme.spacing.xs,
    },
    textCenter: {
      alignItems: 'center',
    },
    eyebrow: {
      ...theme.typography.caption,
      color: theme.colors.accent,
      fontWeight: '600',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
    title: {
      ...theme.typography.subtitle,
      color: theme.colors.text,
    },
    description: {
      ...theme.typography.small,
      color: theme.colors.textSecondary,
    },
    alignCenter: {
      textAlign: 'center',
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    actionText: {
      ...theme.typography.small,
      color: theme.colors.text,
    },
  });
}
