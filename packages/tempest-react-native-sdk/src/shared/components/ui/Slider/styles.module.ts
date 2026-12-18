import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

/** Diameter of a slider thumb; also the horizontal inset of the track. */
export const SLIDER_THUMB_SIZE = 18;
const FIELD_HEIGHT = 28;
const TRACK_HEIGHT = 4;

/**
 * Styles shared by `Slider` and `RangeSlider`, mirroring the web SDK
 * `Slider.module.css` / `RangeSlider.module.css` (28px field, 4px track,
 * 18px outlined thumb).
 *
 * @param theme - Active theme.
 * @returns The style sheet.
 */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      width: '100%',
      gap: theme.spacing.xs,
    },
    labelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
    },
    label: {
      ...theme.typography.smallBold,
      color: theme.colors.text,
    },
    value: {
      ...theme.typography.small,
      fontWeight: '500',
      color: theme.colors.textMuted,
    },
    helper: {
      ...theme.typography.caption,
      fontWeight: '400',
      color: theme.colors.textMuted,
    },
    field: {
      height: FIELD_HEIGHT,
      paddingHorizontal: SLIDER_THUMB_SIZE / 2,
      justifyContent: 'center',
    },
    rail: {
      height: FIELD_HEIGHT,
      justifyContent: 'center',
    },
    track: {
      position: 'absolute',
      left: 0,
      right: 0,
      height: TRACK_HEIGHT,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.surfaceSubtle,
    },
    fill: {
      position: 'absolute',
      height: TRACK_HEIGHT,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.accent,
    },
    thumb: {
      position: 'absolute',
      width: SLIDER_THUMB_SIZE,
      height: SLIDER_THUMB_SIZE,
      marginLeft: -SLIDER_THUMB_SIZE / 2,
      borderRadius: theme.radius.full,
      borderWidth: 2,
      borderColor: theme.colors.accent,
      backgroundColor: theme.colors.surface,
      ...theme.shadows.sm,
    },
    thumbDisabled: {
      borderColor: theme.colors.border,
    },
    disabled: {
      opacity: 0.55,
    },
  });
}

/** Style sheet returned by {@link createStyles}. */
export type SliderStyles = ReturnType<typeof createStyles>;
