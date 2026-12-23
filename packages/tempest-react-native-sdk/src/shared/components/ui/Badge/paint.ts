import type { TextStyle, ViewStyle } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

import type { BadgeAppearance, BadgeVariant } from './index';

type ToneColors = { ink: string; border: string; tint: string; solid: string; onSolid: string };

/**
 * Theme colors of one badge tone, following the web SDK `Badge` matrix.
 * `ink` is the text of `soft` and `outline`: `primaryOnSoft` for `primary`
 * and the `<status>Fg` step for the statuses, because the base color on its
 * own tint (or on the page, for `outline`) falls under 4.5:1 (`accent` on
 * `accentTint` measures 3.83:1, `danger` on `dangerTint` 4.41:1). `border` is
 * the `outline` border and keeps the tone's base color. `neutral` reads in
 * `textSecondary` on `surfaceSubtle`, and its solid fill is `neutralSolid`
 * (`textSecondary` carried white at 2.51:1 in the dark scheme). `primary`
 * solid is `primarySolid` / `primaryOnSolid`, the statuses their
 * `<status>Solid` / `<status>OnSolid`.
 *
 * @param theme Active app theme.
 * @param variant Badge tone.
 * @returns Text ink, outline border, tint, solid fill and on-solid text colors.
 */
function toneColors(theme: AppTheme, variant: BadgeVariant): ToneColors {
  const c = theme.colors;
  switch (variant) {
    case 'neutral':
      return {
        ink: c.textSecondary,
        border: c.textSecondary,
        tint: c.surfaceSubtle,
        solid: c.neutralSolid,
        onSolid: c.neutralOnSolid,
      };
    case 'primary':
      return {
        ink: c.primaryOnSoft,
        border: c.accent,
        tint: c.accentTint,
        solid: c.primarySolid,
        onSolid: c.primaryOnSolid,
      };
    case 'success':
      return { ink: c.successFg, border: c.success, tint: c.successTint, solid: c.successSolid, onSolid: c.successOnSolid };
    case 'warning':
      return { ink: c.warningFg, border: c.warning, tint: c.warningTint, solid: c.warningSolid, onSolid: c.warningOnSolid };
    case 'danger':
      return { ink: c.dangerFg, border: c.danger, tint: c.dangerTint, solid: c.dangerSolid, onSolid: c.dangerOnSolid };
    case 'info':
      return { ink: c.infoFg, border: c.info, tint: c.infoTint, solid: c.infoSolid, onSolid: c.infoOnSolid };
  }
}

/**
 * Box and text paint of a badge for a tone and appearance: `soft` is the
 * tint with the tone's readable ink as text, `solid` the filled tone with its
 * on-solid text, `outline` a 1px border in the tone color on a transparent
 * fill with the same ink as `soft`.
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
      box: { backgroundColor: 'transparent', borderWidth: 1, borderColor: tone.border },
      text: { color: tone.ink },
    };
  }
  return { box: { backgroundColor: tone.tint }, text: { color: tone.ink } };
}
