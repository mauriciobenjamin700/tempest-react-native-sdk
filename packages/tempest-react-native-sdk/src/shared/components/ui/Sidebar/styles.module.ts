import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    sidebar: {
      height: '100%',
      backgroundColor: theme.colors.surface,
      borderRightWidth: StyleSheet.hairlineWidth,
      borderRightColor: theme.colors.border,
      paddingVertical: theme.spacing.md,
    },
    header: {
      paddingHorizontal: theme.spacing.md,
      paddingBottom: theme.spacing.md,
    },
    nav: {
      flex: 1,
    },
    navContent: {
      paddingHorizontal: theme.spacing.sm,
      gap: theme.spacing.sm,
    },
    group: {
      gap: 2,
    },
    section: {
      paddingHorizontal: theme.spacing.md,
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing.xs,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
      fontWeight: '600',
      color: theme.colors.textMuted,
      textTransform: 'uppercase',
    },
    separator: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: theme.colors.border,
      marginVertical: theme.spacing.xs,
    },
    footer: {
      paddingHorizontal: theme.spacing.md,
      paddingTop: theme.spacing.md,
    },
    item: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radius.md,
    },
    itemCollapsed: {
      justifyContent: 'center',
      paddingHorizontal: 0,
    },
    itemActive: {
      backgroundColor: theme.colors.accentTint,
    },
    itemPressed: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    itemDisabled: {
      opacity: 0.4,
    },
    label: {
      flex: 1,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
      color: theme.colors.textSecondary,
    },
    labelActive: {
      color: theme.colors.accent,
      fontWeight: '600',
    },
    badge: {
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
      fontWeight: '600',
      color: theme.colors.textMuted,
    },
  });
}
