import { Platform, StyleSheet } from 'react-native';

import { BOTTOM_TAB_INSET, MAX_CONTENT_WIDTH } from '@/core/constants/app';
import type { AppTheme } from '@/styles';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.colors.background,
      alignItems: 'center',
    },
    container: {
      flex: 1,
      width: '100%',
      maxWidth: MAX_CONTENT_WIDTH,
    },
    header: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: Platform.OS === 'web' ? theme.spacing.xxxl + theme.spacing.lg : theme.spacing.lg,
      paddingBottom: theme.spacing.sm,
      gap: theme.spacing.xs,
    },
    searchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      gap: theme.spacing.sm,
    },
    searchInputWrapper: {
      flex: 1,
    },
    filterButton: {
      width: 46,
      height: 46,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surfaceSubtle,
      borderWidth: 1,
      borderColor: theme.colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    filterButtonActive: {
      backgroundColor: theme.colors.accentTint,
      borderColor: theme.colors.accent,
    },
    filterButtonPressed: {
      opacity: 0.75,
    },
    filterActiveDot: {
      position: 'absolute',
      top: 8,
      right: 8,
      width: 7,
      height: 7,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.accent,
    },
    listContent: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
      paddingBottom: BOTTOM_TAB_INSET + theme.spacing.xl,
      gap: theme.spacing.md,
    },
    columnWrapper: {
      gap: theme.spacing.md,
    },
    cardPressable: {
      flex: 1,
    },
    cardPressed: {
      opacity: 0.8,
    },
    cardContent: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: theme.spacing.md,
      paddingHorizontal: theme.spacing.sm,
    },
    sprite: {
      width: 112,
      height: 112,
    },
    pokemonName: {
      marginTop: theme.spacing.xs,
      textAlign: 'center',
    },
    pokemonId: {
      marginTop: 2,
    },
    stateContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: theme.spacing.xl,
      gap: theme.spacing.md,
    },
  });
}
