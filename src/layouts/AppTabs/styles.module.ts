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
      width: '100%',
      maxWidth: 440,
      minHeight: 64,
      gap: theme.spacing.xs,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      ...theme.shadows.md,
    },
    nativeTabItem: {
      flex: 1,
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
      paddingVertical: theme.spacing.xs,
      paddingHorizontal: theme.spacing.xs,
      borderRadius: theme.radius.full,
    },
    nativeTabItemActive: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    nativeTabLabel: {
      textAlign: 'center',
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
      paddingVertical: theme.spacing.md,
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
