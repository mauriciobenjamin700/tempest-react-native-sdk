import './global.css';

import { Fonts, Palette, Radius, Shadows, Spacing, TypographyScale } from './tokens';

export type ThemeMode = 'light' | 'dark';

export type ThemeColors = {
  [K in keyof typeof Palette.light]: string;
};

export type ThemeColor = keyof ThemeColors;

export interface AppTheme {
  mode: ThemeMode;
  colors: ThemeColors;
  spacing: typeof Spacing;
  radius: typeof Radius;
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
