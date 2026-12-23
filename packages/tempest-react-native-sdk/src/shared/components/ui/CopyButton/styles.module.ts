import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'flex-start',
      gap: theme.spacing.xs,
      paddingVertical: theme.spacing.xs,
      paddingHorizontal: theme.spacing.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.surface,
    },
    pressed: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    copied: {
      backgroundColor: theme.colors.primarySolid,
      borderColor: theme.colors.primarySolid,
    },
    disabled: {
      opacity: 0.5,
    },
    label: {
      color: theme.colors.text,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
      fontWeight: '500',
    },
    labelCopied: {
      color: theme.colors.primaryOnSolid,
    },
  });
}
