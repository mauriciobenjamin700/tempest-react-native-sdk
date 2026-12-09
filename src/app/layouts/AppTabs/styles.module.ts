import { StyleSheet } from 'react-native';

import { MAX_CONTENT_WIDTH } from '@/core/constants/app';
import type { AppTheme } from '@/styles';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    slot: {
      flex: 1,
    },
    nativeBarWrapper: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: 'center',
      paddingHorizontal: theme.spacing.lg,
    },
    nativePillBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      padding: theme.spacing.xs,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      ...theme.shadows.md,
    },
    nativeTabItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.full,
      minWidth: 112,
    },
    nativeTabItemActive: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    nativeTabIcon: {
      width: 20,
      height: 20,
    },
    webListContainer: {
      position: 'absolute',
      width: '100%',
      padding: theme.spacing.lg,
      justifyContent: 'center',
      alignItems: 'center',
      flexDirection: 'row',
    },
    webInnerContainer: {
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.xxl,
      borderRadius: theme.radius.full,
      flexDirection: 'row',
      alignItems: 'center',
      flexGrow: 1,
      gap: theme.spacing.sm,
      maxWidth: MAX_CONTENT_WIDTH,
      borderWidth: 1,
      borderColor: theme.colors.border,
      ...theme.shadows.sm,
    },
    brandText: {
      marginRight: 'auto',
    },
    pressed: {
      opacity: 0.75,
    },
    webTabButtonView: {
      paddingVertical: theme.spacing.xs,
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.full,
    },
    webTabButtonActive: {
      backgroundColor: theme.colors.surface,
    },
    externalPressable: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: theme.spacing.xs,
      marginLeft: theme.spacing.md,
    },
  });
}
