import { StyleSheet } from 'react-native';

import type { AppTheme } from 'tempest-react-native-sdk';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    sidebar: {
      width: 268,
      backgroundColor: theme.colors.surface,
      borderRightWidth: 1,
      borderRightColor: theme.colors.border,
      flexDirection: 'column',
    },
    header: {
      padding: theme.spacing.lg,
      gap: theme.spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    headerTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      padding: theme.spacing.md,
      gap: theme.spacing.lg,
    },
    group: {
      gap: theme.spacing.xs,
    },
    groupTitle: {
      paddingHorizontal: theme.spacing.sm,
      marginBottom: 2,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
    },
    navItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radius.sm,
    },
    navItemActive: {
      backgroundColor: theme.colors.accentTint,
    },
    navItemPressed: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    activeDot: {
      width: 6,
      height: 6,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.accent,
    },
    inactiveDot: {
      width: 6,
      height: 6,
      borderRadius: theme.radius.full,
      backgroundColor: 'transparent',
    },
    navLabel: {
      flex: 1,
      color: theme.colors.textSecondary,
    },
    navLabelActive: {
      color: theme.colors.accent,
      fontWeight: '600',
    },
    emptyText: {
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.md,
    },
    footer: {
      padding: theme.spacing.md,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
    },
  });
