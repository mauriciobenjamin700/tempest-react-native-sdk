import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createMonthGridStyles(theme: AppTheme) {
  return StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
    },
    nav: {
      width: 36,
      height: 36,
      borderRadius: theme.radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    navPressed: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    navText: {
      ...theme.typography.heading,
      color: theme.colors.text,
    },
    title: {
      ...theme.typography.smallBold,
      color: theme.colors.text,
      textAlign: 'center',
      flex: 1,
    },
    titleSpacer: {
      flex: 1,
    },
    table: {
      gap: 2,
    },
    row: {
      flexDirection: 'row',
    },
    weekday: {
      ...theme.typography.caption,
      flex: 1,
      textAlign: 'center',
      color: theme.colors.textMuted,
      paddingVertical: theme.spacing.xs,
    },
    day: {
      flex: 1,
      aspectRatio: 1,
      maxHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.sm,
    },
    dayPressed: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    dayInRange: {
      backgroundColor: theme.colors.accentTint,
      borderRadius: 0,
    },
    dayRangeStart: {
      borderTopRightRadius: 0,
      borderBottomRightRadius: 0,
    },
    dayRangeEnd: {
      borderTopLeftRadius: 0,
      borderBottomLeftRadius: 0,
    },
    daySelected: {
      backgroundColor: theme.colors.primarySolid,
    },
    dayToday: {
      borderWidth: 1,
      borderColor: theme.colors.accent,
    },
    dayDisabled: {
      opacity: 0.35,
    },
    dayText: {
      ...theme.typography.small,
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
    },
    dayTextOutside: {
      color: theme.colors.textMuted,
    },
    dayTextSelected: {
      color: theme.colors.primaryOnSolid,
      fontWeight: '600',
    },
  });
}
