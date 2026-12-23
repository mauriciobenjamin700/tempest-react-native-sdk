import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      gap: theme.spacing.xs,
    },
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      paddingHorizontal: theme.spacing.md,
      minHeight: 46,
    },
    fieldOpen: {
      borderColor: theme.colors.accent,
    },
    fieldError: {
      borderColor: theme.colors.danger,
    },
    fieldDisabled: {
      opacity: 0.6,
    },
    value: {
      ...theme.typography.small,
      color: theme.colors.text,
      flex: 1,
    },
    placeholder: {
      color: theme.colors.textMuted,
    },
    chevron: {
      ...theme.typography.small,
      color: theme.colors.textMuted,
    },
    hint: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
      marginLeft: 2,
    },
    error: {
      ...theme.typography.caption,
      color: theme.colors.danger,
      marginLeft: 2,
    },
    backdrop: {
      flex: 1,
      justifyContent: 'center',
      padding: theme.spacing.lg,
    },
    scrim: {
      ...StyleSheet.absoluteFill,
      backgroundColor: 'rgba(0, 0, 0, 0.4)',
    },
    panel: {
      alignSelf: 'center',
      width: '100%',
      maxWidth: 380,
      flexShrink: 1,
      gap: theme.spacing.md,
      padding: theme.spacing.md,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.background,
      ...theme.shadows.md,
    },
    scroll: {
      flexGrow: 0,
      flexShrink: 1,
    },
    actions: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: theme.spacing.sm,
    },
    months: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      rowGap: theme.spacing.xs,
    },
    monthCell: {
      width: '33.333%',
      paddingVertical: theme.spacing.md,
      borderRadius: theme.radius.sm,
      alignItems: 'center',
    },
    monthCellActive: {
      backgroundColor: theme.colors.primarySolid,
    },
    monthCellDisabled: {
      opacity: 0.35,
    },
    monthText: {
      ...theme.typography.small,
      color: theme.colors.text,
      textTransform: 'capitalize',
    },
    monthTextActive: {
      color: theme.colors.primaryOnSolid,
      fontWeight: '600',
    },
  });
}
