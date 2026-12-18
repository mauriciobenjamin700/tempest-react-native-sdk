import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      gap: theme.spacing.sm,
    },
    frame: {
      width: '100%',
      overflow: 'hidden',
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surfaceSubtle,
    },
    image: {
      position: 'absolute',
    },
    outline: {
      ...StyleSheet.absoluteFill,
      borderWidth: 2,
      borderColor: theme.colors.accent,
      borderRadius: theme.radius.md,
    },
    circle: {
      borderRadius: theme.radius.full,
    },
    controls: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
    },
    zoom: {
      color: theme.colors.textSecondary,
      minWidth: 48,
      textAlign: 'center',
      fontVariant: ['tabular-nums'],
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
  });
}
