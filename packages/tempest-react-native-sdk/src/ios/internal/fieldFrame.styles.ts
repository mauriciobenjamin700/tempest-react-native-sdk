import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../styles/theme';

export function createFieldFrameStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      gap: theme.spacing.xs,
    },
    control: {
      alignSelf: 'flex-start',
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: 'transparent',
    },
    controlError: {
      borderColor: theme.colors.danger,
    },
  });
}
