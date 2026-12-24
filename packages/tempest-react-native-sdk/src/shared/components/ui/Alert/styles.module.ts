import { StyleSheet, type TextStyle, type ViewStyle } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

import type { AlertAppearance, AlertVariant } from './index';

type ToneColors = { ink: string; border: string; tint: string; solid: string; onSolid: string };

/**
 * Resolves the tokens of a tone, following the web SDK `Alert` matrix.
 *
 * `ink` is the text of `soft` and `outline`: the `<status>Fg` step, because
 * the base color on its own tint (or on the page) can fall under 4.5:1
 * (`danger` on `dangerTint` measures 4.41:1 in light). `border` is the
 * `outline` border and keeps the base color. `solid` and `onSolid` are the
 * `<status>Solid` / `<status>OnSolid` pair, measured when the theme is
 * built. `info` uses the `info*` family, `neutral` reads in
 * `textSecondary` over `surfaceSubtle` and fills with `neutralSolid` /
 * `neutralOnSolid`; `error` is the alias of `danger`.
 */
function toneColors(theme: AppTheme, variant: AlertVariant): ToneColors {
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
    case 'info':
      return { ink: c.infoFg, border: c.info, tint: c.infoTint, solid: c.infoSolid, onSolid: c.infoOnSolid };
    case 'success':
      return { ink: c.successFg, border: c.success, tint: c.successTint, solid: c.successSolid, onSolid: c.successOnSolid };
    case 'warning':
      return { ink: c.warningFg, border: c.warning, tint: c.warningTint, solid: c.warningSolid, onSolid: c.warningOnSolid };
    case 'danger':
    case 'error':
      return { ink: c.dangerFg, border: c.danger, tint: c.dangerTint, solid: c.dangerSolid, onSolid: c.dangerOnSolid };
  }
}

/**
 * Builds the container and text colors for a tone and appearance pair.
 *
 * Computed per render instead of listed in the sheet because the 15
 * combinations only differ by which token goes into which slot.
 * `foreground` is the text color, also used for the icon and the close glyph.
 */
export function getAlertToneStyles(
  theme: AppTheme,
  variant: AlertVariant,
  appearance: AlertAppearance
): { container: ViewStyle; text: TextStyle; foreground: string } {
  const tone = toneColors(theme, variant);
  if (appearance === 'solid') {
    return {
      container: { backgroundColor: tone.solid, borderColor: tone.solid },
      text: { color: tone.onSolid },
      foreground: tone.onSolid,
    };
  }
  if (appearance === 'outline') {
    return {
      container: { backgroundColor: 'transparent', borderColor: tone.border },
      text: { color: tone.ink },
      foreground: tone.ink,
    };
  }
  return {
    container: { backgroundColor: tone.tint, borderColor: tone.tint },
    text: { color: tone.ink },
    foreground: tone.ink,
  };
}

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.md,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.md,
      borderWidth: 1,
    },
    icon: {
      paddingTop: 2,
    },
    content: {
      flex: 1,
      gap: theme.spacing.xs,
    },
    title: {
      fontSize: theme.typography.smallBold.fontSize,
      lineHeight: theme.typography.smallBold.lineHeight,
      fontWeight: theme.typography.smallBold.fontWeight,
    },
    description: {
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    close: {
      padding: theme.spacing.xs,
      borderRadius: theme.radius.sm,
    },
    closePressed: {
      opacity: 0.6,
    },
  });
}
