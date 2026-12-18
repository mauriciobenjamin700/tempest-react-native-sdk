import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    region: {
      zIndex: 1000,
      elevation: 6,
    },
    bar: {
      ...theme.shadows.md,
      position: 'absolute',
      left: theme.spacing.lg,
      right: theme.spacing.lg,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radius.md,
      borderWidth: 1,
    },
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
