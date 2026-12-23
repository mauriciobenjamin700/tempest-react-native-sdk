import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

const MARKER_SIZE = 20;

/**
 * Styles of `Timeline`. Each marker tone pairs a fill with the ink of the
 * icon inside it (`markerIcon_<tone>`), measured like the web SDK pairs:
 * `primarySolid` / `primaryOnSolid`, `<status>Solid` / `<status>OnSolid`, and
 * `textSecondary` (the web `--tempest-text-muted` role) carrying `surface`
 * for `neutral`. A single white ink fell to 1.67:1 on the dark `warning` fill.
 *
 * @param theme Active app theme.
 * @returns The component style sheet.
 */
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
      backgroundColor: theme.colors.primarySolid,
    },
    marker_success: {
      backgroundColor: theme.colors.successSolid,
    },
    marker_warning: {
      backgroundColor: theme.colors.warningSolid,
    },
    marker_danger: {
      backgroundColor: theme.colors.dangerSolid,
    },
    marker_neutral: {
      backgroundColor: theme.colors.textSecondary,
    },
    markerIcon: {
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
    markerIcon_primary: {
      color: theme.colors.primaryOnSolid,
    },
    markerIcon_success: {
      color: theme.colors.successOnSolid,
    },
    markerIcon_warning: {
      color: theme.colors.warningOnSolid,
    },
    markerIcon_danger: {
      color: theme.colors.dangerOnSolid,
    },
    markerIcon_neutral: {
      color: theme.colors.surface,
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
