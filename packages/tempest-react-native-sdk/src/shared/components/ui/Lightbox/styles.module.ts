import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

/** Scrim of the full-screen viewer: the theme's text color is near-black in light mode. */
const SCRIM_OPACITY = 'F2';

export function createStyles(theme: AppTheme) {
  const scrim = theme.mode === 'dark' ? theme.colors.background : theme.colors.text;
  return StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: `${scrim}${SCRIM_OPACITY}`,
      paddingVertical: theme.spacing.xl,
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.lg,
    },
    counter: {
      color: theme.colors.accentText,
      fontSize: theme.typography.small.fontSize,
      fontWeight: '600',
    },
    iconButton: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.full,
    },
    disabled: {
      opacity: 0.35,
    },
    stage: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.sm,
    },
    figure: {
      flex: 1,
      height: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
    },
    image: {
      width: '100%',
      flex: 1,
    },
    caption: {
      color: theme.colors.accentText,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
      textAlign: 'center',
    },
    thumbnails: {
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
    },
    thumbnail: {
      width: 56,
      height: 56,
      borderRadius: theme.radius.sm,
      borderWidth: 2,
      borderColor: 'transparent',
      overflow: 'hidden',
      opacity: 0.6,
    },
    thumbnailActive: {
      borderColor: theme.colors.accent,
      opacity: 1,
    },
    thumbnailImage: {
      width: '100%',
      height: '100%',
    },
  });
}
