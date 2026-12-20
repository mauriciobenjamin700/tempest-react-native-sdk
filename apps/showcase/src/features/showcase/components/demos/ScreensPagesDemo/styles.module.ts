import { StyleSheet } from 'react-native';

import type { AppTheme } from 'tempest-react-native-sdk';

/** Creates themed styles for `ScreensPagesDemo`. */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    stack: {
      gap: theme.spacing.sm,
    },
    modalContainer: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    closeBar: {
      paddingHorizontal: theme.spacing.md,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.xs,
      alignItems: 'flex-end',
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.border,
    },
  });
}
