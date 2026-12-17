import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    base: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    variant_rect: {
      width: '100%',
      height: theme.spacing.xl,
      borderRadius: theme.radius.md,
    },
    variant_text: {
      width: '100%',
      height: theme.typography.default.fontSize,
      borderRadius: theme.radius.sm,
    },
    variant_circle: {
      width: theme.spacing.xxxl,
      height: theme.spacing.xxxl,
      borderRadius: theme.radius.full,
    },
  });
}
