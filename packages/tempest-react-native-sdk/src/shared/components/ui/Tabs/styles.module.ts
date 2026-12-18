import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    root: {
      minWidth: 0,
      gap: theme.spacing.md,
    },
    tablist: {
      flexGrow: 0,
    },
    tablistContent: {
      flexDirection: 'row',
      paddingHorizontal: theme.spacing.xs,
    },
    underline: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.border,
    },
    pill: {
      gap: theme.spacing.xs,
      padding: theme.spacing.xs,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.surfaceSubtle,
    },
    tab: {
      minHeight: 44,
      justifyContent: 'center',
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderBottomWidth: 2,
      borderBottomColor: 'transparent',
    },
    tabActive: {
      borderBottomColor: theme.colors.accent,
    },
    tabPill: {
      borderBottomWidth: 0,
      borderRadius: theme.radius.full,
    },
    tabPillActive: {
      backgroundColor: theme.colors.surface,
      ...theme.shadows.sm,
    },
    tabPressed: {
      opacity: 0.7,
    },
    tabDisabled: {
      opacity: 0.4,
    },
    label: {
      fontSize: theme.typography.smallBold.fontSize,
      lineHeight: theme.typography.smallBold.lineHeight,
      fontWeight: theme.typography.smallBold.fontWeight,
      color: theme.colors.textSecondary,
    },
    labelActive: {
      color: theme.colors.accent,
    },
    labelPillActive: {
      color: theme.colors.text,
    },
  });
}
