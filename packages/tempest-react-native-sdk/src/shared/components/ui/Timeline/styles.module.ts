import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

const MARKER_SIZE = 20;

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    timeline: {
      width: '100%',
    },
    item: {
      flexDirection: 'row',
      gap: theme.spacing.md,
    },
    markerColumn: {
      alignItems: 'center',
      width: MARKER_SIZE,
    },
    marker: {
      width: MARKER_SIZE,
      height: MARKER_SIZE,
      borderRadius: theme.radius.full,
      alignItems: 'center',
      justifyContent: 'center',
    },
    marker_primary: {
      backgroundColor: theme.colors.accent,
    },
    marker_success: {
      backgroundColor: theme.colors.success,
    },
    marker_warning: {
      backgroundColor: theme.colors.warning,
    },
    marker_danger: {
      backgroundColor: theme.colors.danger,
    },
    marker_neutral: {
      backgroundColor: theme.colors.textMuted,
    },
    markerIcon: {
      color: theme.colors.accentText,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
    line: {
      flex: 1,
      width: 2,
      marginVertical: theme.spacing.xs,
      backgroundColor: theme.colors.border,
    },
    body: {
      flex: 1,
      minWidth: 0,
      gap: theme.spacing.xs,
    },
    bodySpaced: {
      paddingBottom: theme.spacing.lg,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.sm,
    },
    titleCell: {
      flex: 1,
      minWidth: 0,
    },
    title: {
      color: theme.colors.text,
      fontSize: theme.typography.smallBold.fontSize,
      lineHeight: theme.typography.smallBold.lineHeight,
      fontWeight: theme.typography.smallBold.fontWeight,
    },
    meta: {
      color: theme.colors.textMuted,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
    description: {
      color: theme.colors.textSecondary,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
  });
}
