import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    stack: {
      flexDirection: 'column',
    },
    inline: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'flex-end',
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'flex-start',
    },
    rowItem: {
      flex: 1,
      minWidth: 0,
    },
    section: {
      gap: theme.spacing.md,
    },
    sectionHeader: {
      gap: theme.spacing.xs,
    },
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
    },
    align_start: { justifyContent: 'flex-start' },
    align_center: { justifyContent: 'center' },
    align_end: { justifyContent: 'flex-end' },
    align_between: { justifyContent: 'space-between' },
  });
}
