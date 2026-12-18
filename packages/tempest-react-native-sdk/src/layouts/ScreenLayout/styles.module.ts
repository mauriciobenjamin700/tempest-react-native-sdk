import { StyleSheet } from 'react-native';

import { MAX_CONTENT_WIDTH } from '../../core/constants/app';
import type { AppTheme } from '../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    scrollView: {
      flex: 1,
    },
    scrollContent: {
      flexGrow: 1,
      alignItems: 'center',
    },
    inner: {
      flex: 1,
      width: '100%',
      maxWidth: MAX_CONTENT_WIDTH,
    },
    innerPadded: {
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.lg,
      gap: theme.spacing.lg,
    },
  });
}
