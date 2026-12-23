import { StyleSheet } from 'react-native';

import type { AppTheme } from 'tempest-react-native-sdk';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    stack: {
      gap: theme.spacing.lg,
    },
    avatarRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    avatarItem: {
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    surfaceRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
    surfaceChip: {
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.radius.sm,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    linkRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
    },
    controlGroup: {
      gap: theme.spacing.xs,
    },
    emptyAction: {
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
  });
