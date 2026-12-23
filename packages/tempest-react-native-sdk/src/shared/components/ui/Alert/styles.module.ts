import { StyleSheet, type TextStyle, type ViewStyle } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

import type { AlertAppearance, AlertVariant } from './index';

type ToneColors = { fg: string; tint: string };

/**
 * Resolves the foreground and tinted background tokens for a tone.
 *
 * `info` maps to the theme accent because the palette has no dedicated info
 * token; `neutral` uses the secondary text over the subtle surface; `error`
 * is the alias of `danger`.
 */
function toneColors(theme: AppTheme, variant: AlertVariant): ToneColors {
  const { colors } = theme;
  switch (variant) {
    case 'neutral':
      return { fg: colors.textSecondary, tint: colors.surfaceSubtle };
    case 'info':
      return { fg: colors.accent, tint: colors.accentTint };
    case 'success':
      return { fg: colors.success, tint: colors.successTint };
    case 'warning':
      return { fg: colors.warning, tint: colors.warningTint };
    case 'danger':
    case 'error':
      return { fg: colors.danger, tint: colors.dangerTint };
  }
}

/**
 * WCAG relative luminance of a `#RGB` / `#RRGGBB` / `#RRGGBBAA` color, or
 * `null` when the value is not a hex color (e.g. an `rgb()` override).
 */
function relativeLuminance(color: string): number | null {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(color);
  if (!match) {
    return null;
  }
  const hex =
    match[1].length === 3
      ? match[1].replace(/./g, (c) => c + c)
      : match[1].slice(0, 6);
  const [r, g, b] = [0, 2, 4]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Picks the text color for a solid (filled) tone: `accentText` or the
 * theme's darkest ink (`text` or `background`), whichever contrasts more
 * with the fill.
 *
 * Plays the role of the web SDK's per-tone `--tempest-*-on-solid` tokens:
 * light-theme tones are dark enough for white text, while the dark theme
 * lightens them (e.g. warning `#FBBF24`), where white falls to ~1.7:1 and
 * the dark ink reaches 6:1 or more. Falls back to `accentText` when a color
 * is not hex and its luminance cannot be computed.
 */
function onSolidColor(theme: AppTheme, fill: string): string {
  const { accentText, text, background } = theme.colors;
  const fillLum = relativeLuminance(fill);
  const textLum = relativeLuminance(text);
  const bgLum = relativeLuminance(background);
  const lightLum = relativeLuminance(accentText);
  if (fillLum === null || textLum === null || bgLum === null || lightLum === null) {
    return accentText;
  }
  const [ink, inkLum] = textLum <= bgLum ? [text, textLum] : [background, bgLum];
  const ratio = (a: number, b: number) =>
    (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  return ratio(fillLum, inkLum) > ratio(fillLum, lightLum) ? ink : accentText;
}

/**
 * Builds the container and text colors for a tone and appearance pair.
 *
 * Computed per render instead of listed in the sheet because the 15
 * combinations only differ by which token goes into which slot.
 */
export function getAlertToneStyles(
  theme: AppTheme,
  variant: AlertVariant,
  appearance: AlertAppearance
): { container: ViewStyle; text: TextStyle; foreground: string } {
  const { fg, tint } = toneColors(theme, variant);
  if (appearance === 'solid') {
    const onSolid = onSolidColor(theme, fg);
    return {
      container: { backgroundColor: fg, borderColor: fg },
      text: { color: onSolid },
      foreground: onSolid,
    };
  }
  if (appearance === 'outline') {
    return {
      container: { backgroundColor: 'transparent', borderColor: fg },
      text: { color: fg },
      foreground: fg,
    };
  }
  return {
    container: { backgroundColor: tint, borderColor: tint },
    text: { color: fg },
    foreground: fg,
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
