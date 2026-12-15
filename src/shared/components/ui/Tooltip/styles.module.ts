import { StyleSheet } from 'react-native';

import type { AppTheme } from '@/styles';

const GAP = 8;

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    trigger: {
      alignSelf: 'flex-start',
      position: 'relative',
    },
    bubble: {
      position: 'absolute',
      zIndex: 1000,
      elevation: 8,
      maxWidth: 240,
      paddingVertical: theme.spacing.xs,
      paddingHorizontal: theme.spacing.sm,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.text,
    },
    placement_top: {
      bottom: '100%',
      left: 0,
      marginBottom: GAP,
    },
    placement_bottom: {
      top: '100%',
      left: 0,
      marginTop: GAP,
    },
    placement_left: {
      right: '100%',
      top: 0,
      marginRight: GAP,
    },
    placement_right: {
      left: '100%',
      top: 0,
      marginLeft: GAP,
    },
    text: {
      color: theme.colors.background,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
      fontWeight: theme.typography.caption.fontWeight,
    },
  });
}
