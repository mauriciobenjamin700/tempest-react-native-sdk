import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../styles/theme';

/** Creates themed layout styles for `PermissionPage`. */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: theme.spacing.xl,
      gap: theme.spacing.md,
    },
  });
}
