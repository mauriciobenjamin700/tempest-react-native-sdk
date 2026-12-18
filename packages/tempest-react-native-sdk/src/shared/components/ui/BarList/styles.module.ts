import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    list: {
      gap: theme.spacing.md,
    },
    item: {
      gap: theme.spacing.xs,
    },
    line: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      gap: theme.spacing.md,
    },
    label: {
      flexShrink: 1,
      color: theme.colors.text,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    value: {
      color: theme.colors.text,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
      fontVariant: ['tabular-nums'],
    },
    percentage: {
      color: theme.colors.textMuted,
      fontSize: theme.typography.caption.fontSize,
    },
    track: {
      overflow: 'hidden',
      width: '100%',
      height: 8,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.surfaceSubtle,
    },
    fill: {
      height: '100%',
      borderRadius: theme.radius.sm,
    },
  });
}
