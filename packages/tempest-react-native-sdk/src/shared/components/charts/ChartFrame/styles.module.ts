import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    root: {
      width: '100%',
    },
    canvas: {
      position: 'relative',
    },
    tooltip: {
      position: 'absolute',
      top: 0,
      padding: theme.spacing.sm,
      gap: theme.spacing.xs,
      borderRadius: theme.radius.sm,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      ...theme.shadows.sm,
    },
    tooltipTitle: {
      color: theme.colors.text,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
      fontWeight: '600',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    swatch: {
      width: 10,
      height: 10,
      borderRadius: 2,
    },
    swatchDashed: {
      width: 14,
      height: 0,
      borderTopWidth: 2,
      borderStyle: 'dashed',
      backgroundColor: 'transparent',
    },
    stateContainer: {
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowText: {
      flexShrink: 1,
      color: theme.colors.text,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
    rowValue: {
      marginLeft: 'auto',
      paddingLeft: theme.spacing.sm,
      color: theme.colors.text,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
      fontWeight: '600',
    },
    legend: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: theme.spacing.md,
      marginTop: theme.spacing.sm,
    },
    legendText: {
      color: theme.colors.textMuted,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
  });
}
