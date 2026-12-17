import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    badge: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      paddingVertical: 2,
      paddingHorizontal: theme.spacing.sm,
      borderRadius: theme.radius.full,
    },
    tone_idle: { backgroundColor: theme.colors.successTint },
    tone_syncing: { backgroundColor: theme.colors.accentTint },
    tone_pending: { backgroundColor: theme.colors.warningTint },
    tone_offline: { backgroundColor: theme.colors.surfaceSubtle },
    tone_error: { backgroundColor: theme.colors.dangerTint },
    label: {
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
      fontWeight: '600',
    },
    count: {
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
      fontWeight: '700',
    },
  });
}
