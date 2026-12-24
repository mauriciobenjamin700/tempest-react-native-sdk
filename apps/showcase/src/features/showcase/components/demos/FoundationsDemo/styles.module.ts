import { StyleSheet } from 'react-native';

import type { AppTheme } from 'tempest-react-native-sdk';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    section: {
      gap: theme.spacing.sm,
    },
    scopeCard: {
      gap: theme.spacing.xs,
      padding: theme.spacing.md,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      alignItems: 'flex-start',
    },
    sectionHeading: {
      textTransform: 'uppercase',
      letterSpacing: 0.7,
    },
    swatchGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
    swatchCard: {
      width: 112,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.sm,
      overflow: 'hidden',
      backgroundColor: theme.colors.surface,
    },
    swatchColor: {
      height: 36,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    swatchMeta: {
      padding: theme.spacing.xs,
    },
    spacingList: {
      gap: theme.spacing.xs,
    },
    spacingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    spacingLabel: {
      width: 72,
    },
    spacingBar: {
      height: 10,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.accent,
    },
    radiusGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
    radiusBox: {
      width: 68,
      height: 52,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.accentTint,
      borderWidth: 1,
      borderColor: theme.colors.accent,
    },
    typeList: {
      gap: theme.spacing.xs,
    },
    typeRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
      paddingVertical: 2,
    },
  });
