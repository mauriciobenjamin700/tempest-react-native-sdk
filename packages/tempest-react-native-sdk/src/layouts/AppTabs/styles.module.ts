import { StyleSheet } from 'react-native';

import { MAX_CONTENT_WIDTH } from '../../core/constants/app';
import type { AppTheme } from '../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    slot: {
      flex: 1,
      flexShrink: 1,
      minHeight: 0,
    },
    nativeBarWrapper: {
      width: '100%',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
      backgroundColor: 'transparent',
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
      width: '100%',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      justifyContent: 'center',
      alignItems: 'center',
      flexDirection: 'row',
      backgroundColor: 'transparent',
    },
    webListContainerCompact: {
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
    },
    webInnerContainer: {
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.xl,
      flexDirection: 'row',
      alignItems: 'center',
      flexGrow: 1,
      flexShrink: 1,
      minWidth: 0,
      gap: theme.spacing.sm,
      maxWidth: MAX_CONTENT_WIDTH,
      borderWidth: 1,
      borderColor: theme.colors.border,
      ...theme.shadows.sm,
    },
    webInnerContainerCompact: {
      paddingHorizontal: theme.spacing.sm,
      gap: theme.spacing.xs,
    },
    brandText: {
      marginRight: 'auto',
    },
    webTabsScroll: {
      flexGrow: 0,
      flexShrink: 1,
      minWidth: 0,
    },
    webTabsScrollCompact: {
      flexGrow: 1,
    },
    webTabsContent: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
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
    webHeaderRight: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: theme.spacing.xs,
      marginLeft: theme.spacing.md,
      flexShrink: 0,
    },
    webHeaderRightCompact: {
      marginLeft: 0,
    },
  });
}
