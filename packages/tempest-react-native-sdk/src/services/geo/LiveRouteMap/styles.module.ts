import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../styles/theme';

/** Creates themed styles for `LiveRouteMap` and `LiveRouteMapLegend`. */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    map: {
      position: 'relative',
      width: '100%',
      overflow: 'hidden',
      borderRadius: theme.radius.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    empty: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: theme.spacing.md,
    },
    emptyText: {
      ...theme.typography.small,
      color: theme.colors.textMuted,
      textAlign: 'center',
    },
    markerHit: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'center',
    },
    panel: {
      position: 'absolute',
      width: 240,
      maxWidth: '90%',
      padding: theme.spacing.sm,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.background,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
      gap: theme.spacing.xs,
      ...theme.shadows.sm,
    },
    panelHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.xs,
    },
    panelTitle: {
      ...theme.typography.smallBold,
      color: theme.colors.text,
      flex: 1,
    },
    closeButton: {
      minWidth: 28,
      minHeight: 28,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.sm,
    },
    closeText: {
      ...theme.typography.default,
      color: theme.colors.textMuted,
      fontWeight: '700',
    },
    recenterButton: {
      position: 'absolute',
      right: theme.spacing.sm,
      bottom: theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xs,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.background,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
      ...theme.shadows.sm,
    },
    recenterText: {
      ...theme.typography.caption,
      color: theme.colors.text,
      fontWeight: '600',
    },
    attribution: {
      position: 'absolute',
      left: theme.spacing.xs,
      top: theme.spacing.xs,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 4,
      backgroundColor: theme.colors.background,
      opacity: 0.9,
    },
    attributionText: {
      fontSize: 10,
      color: theme.colors.textMuted,
    },
    legend: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.md,
      alignItems: 'center',
    },
    legendItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    legendText: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
    },
  });
}
