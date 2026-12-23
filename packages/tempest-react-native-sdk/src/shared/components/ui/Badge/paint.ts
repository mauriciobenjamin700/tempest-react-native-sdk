import type { TextStyle, ViewStyle } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

import type { BadgeAppearance, BadgeVariant } from './index';

type ToneColors = { fg: string; tint: string; solid: string; onSolid: string };

/**
 * Theme colors of one badge tone. `neutral` reads in `textSecondary` on
 * `surfaceSubtle` (the original native look); `primary` uses the accent
 * family, with `primarySolid` / `primaryOnSolid` for the solid appearance;
 * the four statuses use their web-aligned `*Solid` / `*OnSolid` tokens.
 *
 * @param theme Active app theme.
 * @param variant Badge tone.
 * @returns Foreground, tint, solid fill and on-solid text colors.
 */
function toneColors(theme: AppTheme, variant: BadgeVariant): ToneColors {
  const c = theme.colors;
  switch (variant) {
    case 'neutral':
      return { fg: c.textSecondary, tint: c.surfaceSubtle, solid: c.textSecondary, onSolid: c.neutralOnSolid };
    case 'primary':
      return { fg: c.accent, tint: c.accentTint, solid: c.primarySolid, onSolid: c.primaryOnSolid };
    case 'success':
      return { fg: c.success, tint: c.successTint, solid: c.successSolid, onSolid: c.successOnSolid };
    case 'warning':
      return { fg: c.warning, tint: c.warningTint, solid: c.warningSolid, onSolid: c.warningOnSolid };
    case 'danger':
      return { fg: c.danger, tint: c.dangerTint, solid: c.dangerSolid, onSolid: c.dangerOnSolid };
    case 'info':
      return { fg: c.info, tint: c.infoTint, solid: c.infoSolid, onSolid: c.infoOnSolid };
  }
}

/**
 * Box and text paint of a badge for a tone and appearance: `soft` is the
 * tint with the tone color as text, `solid` the filled tone with its
 * on-solid text, `outline` a 1px border in the tone color on a transparent
 * fill.
 *
 * @param theme Active app theme.
 * @param variant Badge tone.
 * @param appearance Visual style.
 * @returns The container style and the text style.
 */
export function badgePaint(
  theme: AppTheme,
  variant: BadgeVariant,
  appearance: BadgeAppearance
): { box: ViewStyle; text: TextStyle & { color: string } } {
  const tone = toneColors(theme, variant);
  if (appearance === 'solid') {
    return { box: { backgroundColor: tone.solid }, text: { color: tone.onSolid } };
  }
  if (appearance === 'outline') {
    return {
      box: { backgroundColor: 'transparent', borderWidth: 1, borderColor: tone.fg },
      text: { color: tone.fg },
    };
  }
  return { box: { backgroundColor: tone.tint }, text: { color: tone.fg } };
}
