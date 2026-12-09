import { Platform, StyleSheet } from 'react-native';

import { BOTTOM_TAB_INSET, MAX_CONTENT_WIDTH } from '@/core/constants/app';
import type { AppTheme } from '@/styles';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      flexDirection: 'row',
    },
    safeArea: {
      flex: 1,
      paddingHorizontal: theme.spacing.xl,
      alignItems: 'center',
      gap: theme.spacing.lg,
      paddingTop: Platform.OS === 'web' ? theme.spacing.xxxl : 0,
      paddingBottom: BOTTOM_TAB_INSET + theme.spacing.lg,
      maxWidth: MAX_CONTENT_WIDTH,
    },
    heroSection: {
      alignItems: 'center',
      justifyContent: 'center',
      flex: 1,
      paddingHorizontal: theme.spacing.xl,
      gap: theme.spacing.xl,
    },
    title: {
      textAlign: 'center',
    },
    code: {
      textTransform: 'uppercase',
    },
    stepContainer: {
      gap: theme.spacing.md,
      alignSelf: 'stretch',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.xl,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
  });
}
