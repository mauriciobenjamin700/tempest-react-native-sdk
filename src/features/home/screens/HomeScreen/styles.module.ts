import { StyleSheet } from 'react-native';

import type { AppTheme } from '@/styles';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    header: {
      gap: theme.spacing.sm,
      paddingTop: theme.spacing.sm,
    },
    headerTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.md,
    },
    section: {
      gap: theme.spacing.md,
    },
    buttonRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
    cardStack: {
      gap: theme.spacing.md,
    },
    collapsibleBody: {
      gap: theme.spacing.sm,
    },
  });
}
