import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    rail: {
      width: 80,
      height: '100%',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.md,
      paddingHorizontal: theme.spacing.sm,
      backgroundColor: theme.colors.surface,
      borderRightWidth: StyleSheet.hairlineWidth,
      borderRightColor: theme.colors.border,
    },
    header: {
      alignItems: 'center',
      width: '100%',
      marginBottom: theme.spacing.sm,
    },
    list: {
      flexGrow: 0,
      flexShrink: 1,
      width: '100%',
    },
    listContent: {
      gap: theme.spacing.xs,
    },
    footer: {
      alignItems: 'center',
      width: '100%',
      marginTop: 'auto',
      paddingTop: theme.spacing.sm,
    },
    item: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      width: '100%',
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.xs,
      borderRadius: theme.radius.md,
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
    iconWrap: {
      position: 'relative',
    },
    badge: {
      position: 'absolute',
      top: -6,
      right: -10,
      minWidth: 16,
      height: 16,
      paddingHorizontal: 4,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.dangerSolid,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeText: {
      color: theme.colors.dangerOnSolid,
      fontSize: 10,
      lineHeight: 14,
      fontWeight: '700',
    },
    label: {
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
      fontWeight: theme.typography.caption.fontWeight,
      color: theme.colors.textMuted,
      textAlign: 'center',
    },
    labelActive: {
      color: theme.colors.accent,
    },
  });
}
