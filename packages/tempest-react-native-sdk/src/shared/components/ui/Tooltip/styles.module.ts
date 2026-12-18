import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

const GAP = 8;

/** Widest a tooltip bubble may grow before its text wraps, as in the web SDK. */
export const TOOLTIP_MAX_WIDTH = 240;

/** Height of the vertical rail that centers `left`/`right` bubbles on the trigger. */
const SIDE_RAIL_HEIGHT = 400;

/**
 * Styles of the tooltip.
 *
 * The bubble never sits directly in the trigger-sized wrapper: an absolute
 * child with only `left` set is limited to its container's width, which wrapped
 * the text at the trigger's width. It sits in a "rail" twice as wide as
 * {@link TOOLTIP_MAX_WIDTH}, centered on the trigger's middle, which centers the
 * bubble like the web SDK `translateX(-50%)` and lets it grow to its own width.
 */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    trigger: {
      alignSelf: 'flex-start',
      position: 'relative',
    },
    triggerOpen: {
      zIndex: 1000,
      elevation: 8,
    },
    rail: {
      position: 'absolute',
      zIndex: 1000,
    },
    rail_top: {
      bottom: '100%',
      left: '50%',
      width: TOOLTIP_MAX_WIDTH * 2,
      marginLeft: -TOOLTIP_MAX_WIDTH,
      marginBottom: GAP,
      alignItems: 'center',
    },
    rail_bottom: {
      top: '100%',
      left: '50%',
      width: TOOLTIP_MAX_WIDTH * 2,
      marginLeft: -TOOLTIP_MAX_WIDTH,
      marginTop: GAP,
      alignItems: 'center',
    },
    rail_left: {
      right: '100%',
      top: '50%',
      width: TOOLTIP_MAX_WIDTH,
      height: SIDE_RAIL_HEIGHT,
      marginTop: -SIDE_RAIL_HEIGHT / 2,
      marginRight: GAP,
      alignItems: 'flex-end',
      justifyContent: 'center',
    },
    rail_right: {
      left: '100%',
      top: '50%',
      width: TOOLTIP_MAX_WIDTH,
      height: SIDE_RAIL_HEIGHT,
      marginTop: -SIDE_RAIL_HEIGHT / 2,
      marginLeft: GAP,
      alignItems: 'flex-start',
      justifyContent: 'center',
    },
    bubble: {
      elevation: 8,
      maxWidth: TOOLTIP_MAX_WIDTH,
      paddingVertical: theme.spacing.xs,
      paddingHorizontal: theme.spacing.sm,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.text,
    },
    text: {
      color: theme.colors.background,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
      fontWeight: theme.typography.caption.fontWeight,
    },
  });
}
