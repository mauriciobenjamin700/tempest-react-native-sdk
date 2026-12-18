import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

import { overlayBackdropColor } from '../internal/overlay';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    overlay: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: theme.spacing.lg,
    },
    overlayFullscreen: {
      padding: 0,
    },
    backdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: overlayBackdropColor(theme),
    },
    dialog: {
      width: '100%',
      maxHeight: '90%',
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.border,
      overflow: 'hidden',
      ...theme.shadows.md,
    },
    fullscreen: {
      flex: 1,
      maxWidth: '100%',
      maxHeight: '100%',
      borderRadius: 0,
      borderWidth: 0,
    },
    body: {
      flexGrow: 0,
      flexShrink: 1,
    },
    bodyFullscreen: {
      flexGrow: 1,
    },
    bodyContent: {
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.lg,
      paddingTop: theme.spacing.xs,
      gap: theme.spacing.sm,
    },
    bodyContentNoHeader: {
      paddingTop: theme.spacing.lg,
    },
    bodyText: {
      color: theme.colors.textSecondary,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    footer: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
    },
  });
}
