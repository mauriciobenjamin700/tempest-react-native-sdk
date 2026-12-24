import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../styles/theme';

/** Creates themed styles for `PermissionPrompt`. */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    body: {
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing.md,
    },
    badge: {
      width: 72,
      height: 72,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.accentTint,
      alignItems: 'center',
      justifyContent: 'center',
    },
    texts: {
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    centered: {
      textAlign: 'center',
    },
    actions: {
      flex: 1,
      gap: theme.spacing.xs,
    },
  });
}
