import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.lg,
      gap: theme.spacing.lg,
    },
    illustrationFrame: {
      width: '100%',
      maxWidth: 320,
      minHeight: 180,
      borderRadius: theme.radius.xl,
      backgroundColor: theme.colors.surfaceSubtle,
      borderWidth: 1,
      borderColor: theme.colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      padding: theme.spacing.xl,
    },
    textBlock: {
      width: '100%',
      maxWidth: 440,
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    title: {
      textAlign: 'center',
    },
    description: {
      textAlign: 'center',
    },
  });
}
