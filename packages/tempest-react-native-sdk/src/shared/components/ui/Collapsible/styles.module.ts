import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    container: {
      gap: theme.spacing.sm,
    },
    heading: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    pressedHeading: {
      opacity: 0.75,
    },
    disabledHeading: {
      opacity: 0.5,
    },
    iconChip: {
      width: 28,
      height: 28,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.surfaceSubtle,
      justifyContent: 'center',
      alignItems: 'center',
    },
    chevron: {
      lineHeight: 20,
    },
    chevronOpen: {
      transform: [{ rotate: '90deg' }],
    },
    title: {
      flexShrink: 1,
    },
    content: {
      borderRadius: theme.radius.md,
      padding: theme.spacing.lg,
      borderWidth: 1,
      borderColor: theme.colors.border,
      gap: theme.spacing.sm,
    },
  });
}
