import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      width: '100%',
      gap: theme.spacing.xs,
    },
    labelRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
    },
    labelText: {
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
      color: theme.colors.textMuted,
    },
    bar: {
      width: '100%',
      height: 8,
      backgroundColor: theme.colors.surfaceSubtle,
      borderRadius: theme.radius.full,
      overflow: 'hidden',
    },
    fill: {
      height: '100%',
      borderRadius: theme.radius.full,
    },
    fill_primary: {
      backgroundColor: theme.colors.accent,
    },
    fill_success: {
      backgroundColor: theme.colors.success,
    },
    fill_warning: {
      backgroundColor: theme.colors.warning,
    },
    fill_danger: {
      backgroundColor: theme.colors.danger,
    },
    fillReduced: {
      width: '100%',
      opacity: 0.5,
    },
  });
}
