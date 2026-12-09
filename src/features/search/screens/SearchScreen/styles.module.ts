import { Platform, StyleSheet } from 'react-native';

import { BOTTOM_TAB_INSET } from '@/core/constants/app';
import type { AppTheme } from '@/styles';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    layoutContent: {
      paddingTop:
        Platform.OS === 'web' ? theme.spacing.xxxl + theme.spacing.lg : theme.spacing.lg,
      paddingBottom: BOTTOM_TAB_INSET + theme.spacing.xl,
    },
    header: {
      gap: theme.spacing.xs,
    },
    typesWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
    typeOption: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surfaceSubtle,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    typeOptionSelected: {
      backgroundColor: theme.colors.accentTint,
      borderColor: theme.colors.accent,
    },
    typeDot: {
      width: 10,
      height: 10,
      borderRadius: theme.radius.full,
    },
    section: {
      gap: theme.spacing.md,
    },
  });
}
