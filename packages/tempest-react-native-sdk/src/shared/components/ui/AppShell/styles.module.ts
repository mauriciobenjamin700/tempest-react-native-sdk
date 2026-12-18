import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    shell: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    row: {
      flex: 1,
      flexDirection: 'row',
      minHeight: 0,
    },
    sidebar: {
      flexShrink: 0,
      backgroundColor: theme.colors.surface,
    },
    main: {
      flex: 1,
      minWidth: 0,
    },
    footer: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
    },
    bottomNav: {
      backgroundColor: theme.colors.surface,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
    },
  });
}
