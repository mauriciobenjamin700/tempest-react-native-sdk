import { Platform, StyleSheet } from 'react-native';

import { BOTTOM_TAB_INSET } from '@/core/constants/app';
import type { AppTheme } from '@/styles';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    layoutContent: {
      paddingTop:
        Platform.OS === 'web' ? theme.spacing.xxxl + theme.spacing.lg : theme.spacing.lg,
      paddingBottom: BOTTOM_TAB_INSET + theme.spacing.xl,
      gap: theme.spacing.xl,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: theme.spacing.md,
    },
    greetingGroup: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    greetingText: {
      flex: 1,
      gap: theme.spacing.xs,
    },
    badgeRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    headerRight: {
      alignItems: 'flex-end',
      justifyContent: 'center',
    },
    actionsSection: {
      gap: theme.spacing.md,
    },
    sectionLabel: {
      textTransform: 'uppercase',
      letterSpacing: 0.6,
      paddingHorizontal: theme.spacing.xs,
    },
    actionsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.md,
    },
    childrenSection: {
      gap: theme.spacing.lg,
    },
  });
}
