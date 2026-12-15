import { StyleSheet, type TextStyle, type ViewStyle } from 'react-native';

import type { AppTheme } from '@/styles';

import type { AlertAppearance, AlertVariant } from './index';

type ToneColors = { fg: string; tint: string };

/**
 * Resolves the foreground and tinted background tokens for a tone.
 *
 * `info` maps to the theme accent because the palette has no dedicated info
 * token; `neutral` uses the secondary text over the subtle surface.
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
      return { fg: colors.danger, tint: colors.dangerTint };
  }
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
    return {
      container: { backgroundColor: fg, borderColor: fg },
      text: { color: theme.colors.accentText },
      foreground: theme.colors.accentText,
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
