import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    list: {
      width: '100%',
    },
    row: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    divided: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
    },
    termCell: {
      flexBasis: 120,
      flexGrow: 0,
      flexShrink: 0,
    },
    descriptionCell: {
      flex: 1,
      minWidth: 140,
    },
    term: {
      color: theme.colors.textSecondary,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
      fontWeight: '500',
    },
    description: {
      color: theme.colors.text,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
  });
}
