import { StyleSheet } from 'react-native';

import type { AppTheme } from '@/styles';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    bar: {
      ...theme.shadows.md,
      position: 'absolute',
      left: theme.spacing.lg,
      right: theme.spacing.lg,
      zIndex: 1000,
      elevation: 6,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radius.md,
      borderWidth: 1,
    },
    top: { top: theme.spacing.xl },
    bottom: { bottom: theme.spacing.xl },
    offline: {
      backgroundColor: theme.colors.warningTint,
      borderColor: theme.colors.warning,
    },
    online: {
      backgroundColor: theme.colors.successTint,
      borderColor: theme.colors.success,
    },
    label: {
      flexShrink: 1,
      color: theme.colors.text,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
      fontWeight: '500',
    },
  });
}
