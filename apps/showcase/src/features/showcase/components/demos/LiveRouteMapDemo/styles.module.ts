import { StyleSheet } from 'react-native';

import type { AppTheme } from 'tempest-react-native-sdk';

/** Creates themed styles for `LiveRouteMapDemo`. */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    stack: {
      gap: theme.spacing.md,
    },
    controls: {
      gap: theme.spacing.sm,
    },
    row: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
  });
}
