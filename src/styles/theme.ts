import './global.css';

import { Fonts, Palette, Radius, Shadows, Spacing, TypographyScale } from './tokens';

export type ThemeMode = 'light' | 'dark';

export type ThemePreference = 'light' | 'dark' | 'system';

export type ThemeColors = {
  [K in keyof typeof Palette.light]: string;
};

export type ThemeColor = keyof ThemeColors;

export type ThemeSpacing = {
  [K in keyof typeof Spacing]: number;
};

export type ThemeRadius = {
  [K in keyof typeof Radius]: number;
};

export type ThemeOverrides = {
  colors?: Partial<ThemeColors>;
  spacing?: Partial<ThemeSpacing>;
  radius?: Partial<ThemeRadius>;
};

export interface AppTheme {
  mode: ThemeMode;
  colors: ThemeColors;
  spacing: ThemeSpacing;
  radius: ThemeRadius;
  typography: typeof TypographyScale;
  fonts: typeof Fonts;
  shadows: typeof Shadows;
}

export const lightTheme: AppTheme = {
  mode: 'light',
  colors: Palette.light,
  spacing: Spacing,
  radius: Radius,
  typography: TypographyScale,
  fonts: Fonts,
  shadows: Shadows,
};

export const darkTheme: AppTheme = {
  mode: 'dark',
  colors: Palette.dark,
  spacing: Spacing,
  radius: Radius,
  typography: TypographyScale,
  fonts: Fonts,
  shadows: Shadows,
};

export const themes: Record<ThemeMode, AppTheme> = {
  light: lightTheme,
  dark: darkTheme,
};

function mergeDefined<T extends Record<string, unknown>>(base: T, overrides?: Partial<T>): T {
  if (!overrides) {
    return base;
  }

  const merged = { ...base };
  for (const key of Object.keys(overrides) as (keyof T)[]) {
    const value = overrides[key];
    if (value !== undefined) {
      merged[key] = value;
    }
  }
  return merged;
}

export function createTheme(mode: ThemeMode, overrides?: ThemeOverrides): AppTheme {
  const base = themes[mode];
  if (!overrides) {
    return base;
  }

  return {
    ...base,
    colors: mergeDefined(base.colors, overrides.colors),
    spacing: mergeDefined(base.spacing, overrides.spacing),
    radius: mergeDefined(base.radius, overrides.radius),
  };
}
