import { StyleSheet } from 'react-native';

import { MAX_CONTENT_WIDTH } from '@/core/constants/app';
import type { AppTheme } from '@/styles';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    scrollView: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    contentContainer: {
      flexGrow: 1,
      alignItems: 'center',
      padding: theme.spacing.lg,
    },
    inner: {
      width: '100%',
      maxWidth: MAX_CONTENT_WIDTH,
      gap: theme.spacing.lg,
    },
    headerTitle: {
      alignItems: 'center',
    },
    heroCard: {
      alignItems: 'center',
      padding: theme.spacing.xl,
      borderRadius: theme.radius.xl,
      gap: theme.spacing.sm,
    },
    heroImage: {
      width: 220,
      height: 220,
    },
    typesRow: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    typeLabel: {
      paddingVertical: theme.spacing.xs,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.surface,
    },
    tabRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      gap: theme.spacing.xs,
    },
    tabButton: {
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.surfaceSubtle,
    },
    tabButtonActive: {
      backgroundColor: theme.colors.accentTint,
    },
    formsRow: {
      flexDirection: 'row',
      gap: theme.spacing.md,
    },
    formCard: {
      flex: 1,
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    formImage: {
      width: 100,
      height: 100,
    },
    sectionList: {
      gap: theme.spacing.sm,
    },
    detailRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    movesWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
    moveItem: {
      paddingVertical: theme.spacing.xs,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.surfaceSubtle,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    stateContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.background,
      padding: theme.spacing.xl,
      gap: theme.spacing.sm,
    },
  });
}
