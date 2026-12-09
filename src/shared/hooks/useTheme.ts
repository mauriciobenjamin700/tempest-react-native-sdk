import { createContext, useContext } from 'react';

import { themes, type AppTheme, type ThemeMode } from '@/styles';

export type ThemeContextValue = {
  mode: ThemeMode;
  theme: AppTheme;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
};

export const ThemeModeContext = createContext<ThemeContextValue>({
  mode: 'light',
  theme: themes.light,
  setMode: () => {},
  toggleMode: () => {},
});

export function useTheme(): AppTheme {
  return useContext(ThemeModeContext).theme;
}

export function useThemeMode(): ThemeContextValue {
  return useContext(ThemeModeContext);
}
