import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export const GUTTER_WIDTH = 48;

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.background,
      overflow: 'hidden',
    },
    head: {
      flexDirection: 'row',
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    gutter: {
      width: GUTTER_WIDTH,
    },
    gutterText: {
      width: GUTTER_WIDTH,
      paddingHorizontal: 2,
      color: theme.colors.textMuted,
      fontSize: 10,
      textAlign: 'center',
      alignSelf: 'center',
    },
    dayHead: {
      flex: 1,
      paddingVertical: theme.spacing.sm,
      textAlign: 'center',
      color: theme.colors.textSecondary,
      fontSize: theme.typography.caption.fontSize,
      fontWeight: '600',
    },
    today: {
      color: theme.colors.accent,
    },
    allDayLane: {
      flexDirection: 'row',
      paddingVertical: theme.spacing.xs,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    allDayTrack: {
      flex: 1,
      gap: 2,
    },
    allDayEvent: {
      paddingHorizontal: theme.spacing.sm,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.primarySolid,
    },
    eventText: {
      color: theme.colors.primaryOnSolid,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: 18,
    },
    eventTime: {
      color: theme.colors.primaryOnSolid,
      fontSize: 10,
      opacity: 0.85,
    },
    body: {
      flexDirection: 'row',
    },
    hourLabel: {
      position: 'absolute',
      right: theme.spacing.xs,
      color: theme.colors.textMuted,
      fontSize: 10,
      fontVariant: ['tabular-nums'],
    },
    dayColumn: {
      flex: 1,
      borderLeftWidth: 1,
      borderLeftColor: theme.colors.border,
    },
    todayColumn: {
      backgroundColor: theme.colors.surface,
    },
    hourLine: {
      position: 'absolute',
      left: 0,
      right: 0,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
    },
    event: {
      position: 'absolute',
      overflow: 'hidden',
      paddingVertical: 2,
      paddingHorizontal: theme.spacing.xs,
      borderWidth: 1,
      borderColor: theme.colors.background,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.primarySolid,
    },
    nowLine: {
      position: 'absolute',
      left: 0,
      right: 0,
      height: 2,
      backgroundColor: theme.colors.danger,
    },
  });
}
