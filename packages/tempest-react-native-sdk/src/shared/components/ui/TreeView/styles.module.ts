import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    tree: {
      width: '100%',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      minHeight: 44,
      paddingRight: theme.spacing.sm,
      borderRadius: theme.radius.sm,
    },
    selected: {
      backgroundColor: theme.colors.accentTint,
    },
    pressed: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    disabled: {
      opacity: 0.5,
    },
    chevron: {
      width: 20,
      height: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chevronOpen: {
      transform: [{ rotate: '90deg' }],
    },
    label: {
      flexShrink: 1,
      color: theme.colors.text,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    labelSelected: {
      color: theme.colors.accent,
      fontWeight: '600',
    },
  });
}
