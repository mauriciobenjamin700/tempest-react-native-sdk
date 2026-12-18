import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    container: {
      gap: theme.spacing.xs,
    },
    text: {
      ...theme.typography.small,
      color: theme.colors.text,
    },
    measure: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      opacity: 0,
    },
    toggle: {
      alignSelf: 'flex-start',
    },
    togglePressed: {
      opacity: 0.7,
    },
    toggleLabel: {
      ...theme.typography.smallBold,
      color: theme.colors.accent,
    },
  });
}
