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
      flexDirection: 'row',
      justifyContent: 'center',
    },
    container: {
      maxWidth: MAX_CONTENT_WIDTH,
      flexGrow: 1,
    },
    titleContainer: {
      gap: theme.spacing.md,
      alignItems: 'center',
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.xxxl,
    },
    centerText: {
      textAlign: 'center',
    },
    pressed: {
      opacity: 0.7,
    },
    linkButton: {
      flexDirection: 'row',
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.radius.full,
      justifyContent: 'center',
      gap: theme.spacing.xs,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    sectionsWrapper: {
      gap: theme.spacing.xxl,
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.md,
    },
    collapsibleContent: {
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    imageTutorial: {
      width: '100%',
      aspectRatio: 296 / 171,
      borderRadius: theme.radius.md,
      marginTop: theme.spacing.sm,
    },
    imageReact: {
      width: 100,
      height: 100,
      alignSelf: 'center',
    },
  });
}
