import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

/** Styles of the shared {@link MenuList} panel. */
export function createMenuStyles(theme: AppTheme) {
  return StyleSheet.create({
    menu: {
      minWidth: 180,
      maxWidth: 300,
      flexShrink: 1,
      paddingVertical: theme.spacing.xs,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      ...theme.shadows.md,
    },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      minHeight: 40,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    itemActive: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    itemDisabled: {
      opacity: 0.5,
    },
    itemText: {
      color: theme.colors.text,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    itemDanger: {
      color: theme.colors.danger,
    },
    check: {
      width: 16,
      alignItems: 'center',
    },
    separator: {
      height: StyleSheet.hairlineWidth,
      marginVertical: theme.spacing.xs,
      backgroundColor: theme.colors.border,
    },
    labelRow: {
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    labelText: {
      color: theme.colors.textMuted,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
      fontWeight: '600',
    },
  });
}
