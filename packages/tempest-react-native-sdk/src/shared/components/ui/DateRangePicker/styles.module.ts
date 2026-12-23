import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    root: {
      gap: theme.spacing.sm,
      padding: theme.spacing.md,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    months: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.lg,
    },
    month: {
      flexGrow: 1,
      flexBasis: 260,
      gap: theme.spacing.sm,
    },
    title: {
      ...theme.typography.smallBold,
      color: theme.colors.text,
      textAlign: 'center',
    },
    presets: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.xs,
    },
    presetChip: {
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xs,
      borderRadius: theme.radius.full,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
    presetChipActive: {
      borderColor: theme.colors.primarySolid,
      backgroundColor: theme.colors.primarySolid,
    },
    presetLabel: {
      ...theme.typography.caption,
      color: theme.colors.text,
    },
    presetLabelActive: {
      color: theme.colors.primaryOnSolid,
      fontWeight: '600',
    },
    times: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.md,
      paddingTop: theme.spacing.xs,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
    },
    timeField: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    timeControls: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    timeLabel: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
      fontWeight: '600',
    },
    timeSeparator: {
      ...theme.typography.small,
      color: theme.colors.textMuted,
    },
  });
}
