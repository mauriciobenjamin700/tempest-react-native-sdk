import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceSubtle,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      padding: 3,
      gap: 2,
    },
    disabled: {
      opacity: 0.5,
    },
    option: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
      borderRadius: theme.radius.sm,
    },
    optionSelected: {
      backgroundColor: theme.colors.surface,
      ...theme.shadows.sm,
    },
    optionPressed: {
      opacity: 0.8,
    },
    label: {
      color: theme.colors.textSecondary,
      fontWeight: '500',
    },
    labelSelected: {
      color: theme.colors.text,
      fontWeight: '600',
    },
  });
}
