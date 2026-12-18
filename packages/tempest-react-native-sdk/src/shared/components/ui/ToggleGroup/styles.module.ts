import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    group: {
      flexDirection: 'row',
      alignItems: 'stretch',
      alignSelf: 'flex-start',
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      overflow: 'hidden',
    },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      minHeight: 36,
      paddingHorizontal: theme.spacing.md,
      marginLeft: -1,
      borderLeftWidth: 1,
      borderLeftColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    selected: {
      backgroundColor: theme.colors.accentTint,
    },
    touching: {
      opacity: 0.85,
    },
    disabled: {
      opacity: 0.55,
    },
    label: {
      color: theme.colors.text,
      fontWeight: '500',
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    labelSelected: {
      color: theme.colors.accent,
    },
  });
}
