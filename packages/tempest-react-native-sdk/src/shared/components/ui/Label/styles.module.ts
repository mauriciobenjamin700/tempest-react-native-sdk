import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    container: {
      gap: 2,
    },
    disabled: {
      opacity: 0.5,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    tone_default: {
      color: theme.colors.text,
    },
    tone_muted: {
      color: theme.colors.textSecondary,
    },
    tone_error: {
      color: theme.colors.danger,
    },
    required: {
      color: theme.colors.danger,
    },
    hintText: {
      color: theme.colors.textMuted,
    },
    errorText: {
      color: theme.colors.danger,
    },
  });
}
