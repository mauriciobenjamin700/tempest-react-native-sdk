import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    recorder: {
      gap: theme.spacing.sm,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.primarySolid,
    },
    stop: {
      backgroundColor: theme.colors.dangerSolid,
    },
    secondary: {
      backgroundColor: theme.colors.surfaceSubtle,
      borderWidth: 1,
      borderColor: theme.colors.border,
      paddingHorizontal: theme.spacing.md,
    },
    pressed: {
      opacity: 0.85,
    },
    disabled: {
      opacity: 0.5,
    },
    buttonText: {
      color: theme.colors.primaryOnSolid,
      fontWeight: '600',
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    stopText: {
      color: theme.colors.dangerOnSolid,
    },
    meter: {
      flex: 1,
      height: 6,
      borderRadius: 3,
      overflow: 'hidden',
      backgroundColor: theme.colors.border,
    },
    meterFill: {
      height: '100%',
      backgroundColor: theme.colors.success,
    },
    clock: {
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    max: {
      color: theme.colors.textMuted,
    },
    status: {
      color: theme.colors.textSecondary,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
  });
}
