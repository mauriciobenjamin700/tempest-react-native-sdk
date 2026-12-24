import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../styles/theme';

/** Creates themed layout styles for `StatusPage`. */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: theme.spacing.xl,
    },
    content: {
      width: '100%',
      maxWidth: 420,
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    iconBubble: {
      width: 64,
      height: 64,
      borderRadius: theme.radius.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
    },
    iconBubbleDanger: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.danger,
    },
    iconBubbleWarning: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.warning,
    },
    title: {
      textAlign: 'center',
    },
    description: {
      textAlign: 'center',
    },
    meta: {
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xs,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
      maxWidth: '100%',
    },
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: theme.spacing.sm,
    },
    extra: {
      width: '100%',
    },
  });
}
