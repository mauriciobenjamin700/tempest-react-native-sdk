import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

import { overlayBackdropColor } from '../internal/overlay';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    root: {
      flex: 1,
    },
    backdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: overlayBackdropColor(theme),
    },
    fill: {
      flex: 1,
    },
    panel: {
      position: 'absolute',
      backgroundColor: theme.colors.background,
      ...theme.shadows.md,
    },
    edge_top: {
      borderBottomLeftRadius: theme.radius.xl,
      borderBottomRightRadius: theme.radius.xl,
    },
    edge_bottom: {
      borderTopLeftRadius: theme.radius.xl,
      borderTopRightRadius: theme.radius.xl,
    },
    edge_left: {},
    edge_right: {},
    handle: {
      alignSelf: 'center',
      width: 36,
      height: 4,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.border,
      marginVertical: theme.spacing.sm,
    },
    body: {
      flex: 1,
    },
    bodyFit: {
      flexGrow: 0,
      flexShrink: 1,
    },
    bodyContent: {
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      gap: theme.spacing.sm,
    },
    bodyText: {
      color: theme.colors.text,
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
