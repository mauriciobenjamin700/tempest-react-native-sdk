import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export type AppBarToneColors = { background: string; ink: string };

/**
 * Background and ink of each `AppBar` tone. `inverse` swaps the page
 * background and text tokens, the closest native match to the web inverse
 * surface; `transparent` keeps the page ink.
 */
export function getAppBarToneColors(theme: AppTheme): Record<string, AppBarToneColors> {
  return {
    surface: { background: theme.colors.surface, ink: theme.colors.text },
    primary: { background: theme.colors.primarySolid, ink: theme.colors.primaryOnSolid },
    inverse: { background: theme.colors.text, ink: theme.colors.background },
    transparent: { background: 'transparent', ink: theme.colors.text },
  };
}

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 56,
      paddingHorizontal: theme.spacing.md,
      gap: theme.spacing.sm,
    },
    bordered: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.border,
    },
    leading: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    leadingShrink: {
      flexShrink: 1,
    },
    actionsFill: {
      flexGrow: 1,
    },
    sideCentered: {
      flexGrow: 1,
      flexShrink: 0,
      flexBasis: 'auto',
    },
    title: {
      fontSize: theme.typography.heading.fontSize,
      lineHeight: theme.typography.heading.lineHeight,
      fontWeight: theme.typography.heading.fontWeight,
    },
    brand: {
      flexShrink: 0,
      fontSize: theme.typography.heading.fontSize,
      lineHeight: theme.typography.heading.lineHeight,
      fontWeight: theme.typography.heading.fontWeight,
    },
    brandShrink: {
      flexShrink: 1,
    },
    titleFill: {
      flex: 1,
    },
    // Never combine with `flex: 1`: Yoga then resolves the basis to 0 and the title disappears.
    titleCentered: {
      flexGrow: 0,
      flexShrink: 1,
      textAlign: 'center',
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: theme.spacing.xs,
    },
    iconBtn: {
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.full,
    },
    pressed: {
      opacity: 0.6,
    },
  });
}
