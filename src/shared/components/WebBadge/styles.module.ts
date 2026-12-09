import { StyleSheet } from 'react-native';

import type { AppTheme } from '@/styles';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    container: {
      padding: theme.spacing.xxl,
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    versionText: {
      textAlign: 'center',
    },
    badgeImage: {
      width: 123,
      aspectRatio: 123 / 24,
    },
  });
}
