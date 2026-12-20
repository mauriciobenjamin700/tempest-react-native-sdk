import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../styles/theme';

/** Creates themed layout styles for `ProfilePage`. */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    container: {
      gap: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
    },
    header: {
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.md,
    },
    headerText: {
      alignItems: 'center',
      gap: 2,
    },
    section: {
      gap: theme.spacing.xs,
    },
    sectionTitle: {
      paddingHorizontal: theme.spacing.xs,
    },
    sectionCard: {
      padding: 0,
      overflow: 'hidden',
    },
    signOutButton: {
      marginTop: theme.spacing.sm,
    },
  });
}
