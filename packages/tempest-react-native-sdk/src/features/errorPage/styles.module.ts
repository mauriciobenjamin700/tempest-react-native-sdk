import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../styles/theme';

/** Creates themed layout styles for `ErrorDetails`. */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    detailsCard: {
      width: '100%',
      padding: theme.spacing.md,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
      gap: theme.spacing.sm,
    },
    detailsScroll: {
      maxHeight: 160,
    },
    detailsText: {
      fontFamily: theme.fonts.mono,
    },
  });
}
