import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      gap: theme.spacing.sm,
    },
    sectionTitle: {
      paddingHorizontal: theme.spacing.xs,
      letterSpacing: 0.4,
      textTransform: 'uppercase',
    },
    card: {
      overflow: 'hidden',
    },
    footer: {
      paddingHorizontal: theme.spacing.xs,
    },
  });
}
