import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

const TRACK_WIDTH = 36;
const TRACK_HEIGHT = 20;
const THUMB_SIZE = 16;
const THUMB_INSET = 2;

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    disabled: {
      opacity: 0.55,
    },
    track: {
      width: TRACK_WIDTH,
      height: TRACK_HEIGHT,
      padding: THUMB_INSET,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.textMuted,
      justifyContent: 'center',
    },
    trackOn: {
      backgroundColor: theme.colors.accent,
    },
    thumb: {
      width: THUMB_SIZE,
      height: THUMB_SIZE,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.accentText,
      ...theme.shadows.sm,
    },
    thumbOn: {
      transform: [{ translateX: TRACK_WIDTH - THUMB_SIZE - THUMB_INSET * 2 }],
    },
  });
}
