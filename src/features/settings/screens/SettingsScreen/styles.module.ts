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
    header: {
      gap: theme.spacing.xs,
    },
    themePickerContainer: {
      padding: theme.spacing.lg,
      gap: theme.spacing.md,
    },
    themeSegmentedTrack: {
      flexDirection: 'row',
      backgroundColor: theme.colors.surfaceSubtle,
      borderRadius: theme.radius.md,
      padding: theme.spacing.xs,
      gap: theme.spacing.xs,
    },
    themeSegment: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.radius.sm,
    },
    themeSegmentActive: {
      backgroundColor: theme.colors.surface,
      ...theme.shadows.sm,
    },
    themeSegmentPressed: {
      opacity: 0.8,
    },
    footerNote: {
      textAlign: 'center',
      paddingTop: theme.spacing.xs,
    },
  });
}
