import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    horizontal: {
      flexDirection: 'row',
      alignItems: 'flex-start',
    },
    vertical: {
      flexDirection: 'column',
    },
    step: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    stepHorizontal: {
      flexShrink: 1,
    },
    pressed: {
      opacity: 0.7,
    },
    dot: {
      width: 28,
      height: 28,
      borderRadius: theme.radius.full,
      borderWidth: 2,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dotActive: {
      borderColor: theme.colors.accent,
      backgroundColor: theme.colors.accentTint,
    },
    dotCompleted: {
      borderColor: theme.colors.primarySolid,
      backgroundColor: theme.colors.primarySolid,
    },
    dotText: {
      ...theme.typography.caption,
      color: theme.colors.textSecondary,
      fontWeight: '700',
    },
    dotTextActive: {
      color: theme.colors.accent,
    },
    dotTextCompleted: {
      color: theme.colors.primaryOnSolid,
    },
    labelGroup: {
      flexShrink: 1,
    },
    label: {
      ...theme.typography.smallBold,
      color: theme.colors.textSecondary,
    },
    labelActive: {
      color: theme.colors.text,
    },
    description: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
    },
    connectorHorizontal: {
      flex: 1,
      minWidth: theme.spacing.md,
      height: 2,
      marginTop: 13,
      marginHorizontal: theme.spacing.sm,
      backgroundColor: theme.colors.border,
    },
    connectorVertical: {
      width: 2,
      minHeight: theme.spacing.lg,
      marginLeft: 13,
      marginVertical: theme.spacing.xs,
      backgroundColor: theme.colors.border,
    },
    connectorCompleted: {
      backgroundColor: theme.colors.accent,
    },
  });
}
