import { createContext, useContext } from 'react';

import { themes, type AppTheme, type ThemeMode, type ThemePreference } from '../../styles/theme';

export type ThemeContextValue = {
  mode: ThemeMode;
  preference: ThemePreference;
  theme: AppTheme;
  setMode: (mode: ThemeMode) => void;
  setPreference: (preference: ThemePreference) => void;
  toggleMode: () => void;
  toggleTheme: () => void;
};

export const ThemeModeContext = createContext<ThemeContextValue>({
  mode: 'light',
  preference: 'system',
  theme: themes.light,
  setMode: () => {},
  setPreference: () => {},
  toggleMode: () => {},
  toggleTheme: () => {},
});

export function useTheme(): AppTheme {
  return useContext(ThemeModeContext).theme;
}

export function useThemeMode(): ThemeContextValue {
  return useContext(ThemeModeContext);
}
