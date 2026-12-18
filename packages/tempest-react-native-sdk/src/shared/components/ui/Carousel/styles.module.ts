import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    root: {
      gap: theme.spacing.sm,
    },
    viewport: {
      position: 'relative',
      overflow: 'hidden',
      borderRadius: theme.radius.md,
    },
    slide: {
      overflow: 'hidden',
    },
    arrow: {
      position: 'absolute',
      top: '50%',
      marginTop: -18,
      width: 36,
      height: 36,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      ...theme.shadows.sm,
    },
    prev: {
      left: theme.spacing.sm,
    },
    next: {
      right: theme.spacing.sm,
    },
    arrowDisabled: {
      opacity: 0.4,
    },
    arrowText: {
      ...theme.typography.heading,
      color: theme.colors.text,
    },
    dots: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.border,
    },
    dotActive: {
      width: 20,
      backgroundColor: theme.colors.accent,
    },
    dotHit: {
      minWidth: 24,
      minHeight: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
}
