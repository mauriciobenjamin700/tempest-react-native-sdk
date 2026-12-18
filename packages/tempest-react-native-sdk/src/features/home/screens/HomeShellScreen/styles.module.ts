import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    layoutContent: {
      paddingTop: theme.spacing.lg,
      paddingBottom: theme.spacing.xl,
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
