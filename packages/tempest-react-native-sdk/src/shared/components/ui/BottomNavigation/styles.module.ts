import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    bar: {
      flexDirection: 'row',
      width: '100%',
    },
    barFramed: {
      backgroundColor: theme.colors.surface,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
    },
    item: {
      flex: 1,
      flexBasis: 0,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      minHeight: 56,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: 4,
    },
    itemPressed: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    itemDisabled: {
      opacity: 0.4,
    },
    iconWrap: {
      position: 'relative',
      alignItems: 'center',
      justifyContent: 'center',
    },
    badge: {
      position: 'absolute',
      top: -4,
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
