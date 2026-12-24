import { getMaterialColors, isDynamicColorAvailable, type MaterialColors } from '@expo/ui/jetpack-compose';
import { useMemo } from 'react';
import { type ColorValue, Platform, useColorScheme } from 'react-native';

import type { ThemeMode, ThemeOverrides } from '../../styles/theme';

import { materialColorsToThemeOverrides } from './materialYouTheme';

/**
 * Options of {@link useMaterialYouColors} and
 * {@link useMaterialYouThemeOverrides}. Same fields as the `@expo/ui`
 * `UseMaterialColorsOptions`.
 */
export type MaterialYouColorsOptions = {
  /** Palette to read. Defaults to the system appearance. */
  colorScheme?: ThemeMode;
  /**
   * Seed for a generated Material 3 palette. When set, the palette is derived
   * from it on every Android version instead of from the wallpaper.
   */
  seedColor?: ColorValue;
  /** Contrast of the seeded palette, from `-1` to `1`. Default `0`. */
  contrastLevel?: number;
};

/** Result of {@link useMaterialYouColors}. */
export type MaterialYouColorsResult = {
  /** Material 3 palette (`#RRGGBBAA`), or `null` off Android. */
  colors: MaterialColors | null;
  /**
   * `true` when `colors` comes from the wallpaper: the device provides
   * dynamic colors (Android 12+) and no `seedColor` was given. `false` means
   * the palette is the `seedColor` one or the Material 3 baseline.
   */
  isDynamic: boolean;
};

/**
 * Reads the Material You palette of the device through `@expo/ui`'s
 * `getMaterialColors`.
 *
 * Unlike most of `tempest-react-native-sdk/android`, it does not throw off
 * Android, in development either: it returns `{ colors: null, isDynamic:
 * false }`, like {@link useMaterialYouThemeOverrides} returns `undefined`, so
 * a screen shared with iOS and web can call it and fall back to the Tempest
 * palette when `colors` is `null`. The palette is read
 * synchronously and memoized per scheme/seed/contrast; a wallpaper change is
 * picked up on the next appearance change or remount, not live.
 *
 * @param options - {@link MaterialYouColorsOptions}.
 * @returns {@link MaterialYouColorsResult}.
 */
export function useMaterialYouColors(options: MaterialYouColorsOptions = {}): MaterialYouColorsResult {
  const supported = Platform.OS === 'android';
  const systemScheme = useColorScheme();
  const scheme: ThemeMode = options.colorScheme ?? (systemScheme === 'dark' ? 'dark' : 'light');
  const { seedColor, contrastLevel } = options;

  return useMemo(() => {
    if (!supported) {
      return { colors: null, isDynamic: false };
    }
    return {
      colors: getMaterialColors({ scheme, seedColor, contrastLevel }),
      isDynamic: isDynamicColorAvailable && seedColor == null,
    };
  }, [supported, scheme, seedColor, contrastLevel]);
}

/** Light and dark overrides, the shape of `TempestProvider`'s `themeOverrides`. */
export type MaterialYouThemeOverrides = {
  light: ThemeOverrides;
  dark: ThemeOverrides;
};

/**
 * Builds Tempest theme overrides from the Material You palette for both
 * schemes, so the whole SDK follows the user's wallpaper colors.
 *
 * Like {@link useMaterialYouColors}, and unlike most of `tempest-react-native-sdk/android`, it does not throw off
 * Android, in development either: it returns `undefined`, which
 * `TempestProvider` treats as "no overrides", so one shared root `_layout`
 * can call it on every platform. Call it above `TempestProvider` (it needs no
 * theme context).
 *
 * @param options - `seedColor` and `contrastLevel` (the scheme is fixed per key).
 * @returns `{ light, dark }` overrides, or `undefined` off Android.
 *
 * @example
 * const overrides = useMaterialYouThemeOverrides();
 * return <TempestProvider themeOverrides={overrides}>{children}</TempestProvider>;
 */
export function useMaterialYouThemeOverrides(
  options: Omit<MaterialYouColorsOptions, 'colorScheme'> = {}
): MaterialYouThemeOverrides | undefined {
  const supported = Platform.OS === 'android';
  const { seedColor, contrastLevel } = options;

  return useMemo(() => {
    if (!supported) {
      return undefined;
    }
    return {
      light: materialColorsToThemeOverrides(getMaterialColors({ scheme: 'light', seedColor, contrastLevel })),
      dark: materialColorsToThemeOverrides(getMaterialColors({ scheme: 'dark', seedColor, contrastLevel })),
    };
  }, [supported, seedColor, contrastLevel]);
}
