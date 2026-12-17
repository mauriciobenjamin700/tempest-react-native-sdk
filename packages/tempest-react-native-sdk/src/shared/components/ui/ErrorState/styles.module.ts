import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    container: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: theme.spacing.xxl,
      paddingHorizontal: theme.spacing.xl,
      gap: theme.spacing.md,
    },
    iconWrapper: {
      width: 56,
      height: 56,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.dangerTint,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconText: {
      fontSize: theme.typography.heading.fontSize,
      lineHeight: theme.typography.heading.lineHeight,
      color: theme.colors.danger,
    },
    textGroup: {
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    title: {
      textAlign: 'center',
    },
    description: {
      textAlign: 'center',
      maxWidth: 300,
    },
    action: {
      marginTop: theme.spacing.xs,
    },
  });
}
