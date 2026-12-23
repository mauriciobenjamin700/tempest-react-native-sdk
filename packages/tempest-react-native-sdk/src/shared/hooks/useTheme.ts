import { createContext, useContext } from 'react';

import { themes, type AppTheme, type ThemeMode, type ThemePreference } from '../../styles/theme';

/** Value of {@link ThemeModeContext}, provided by `TempestProvider`. */
export type ThemeContextValue = {
  /** Mode in effect: the preference, with `'system'` resolved from the device color scheme. */
  mode: ThemeMode;
  /** Stored choice: `'light'`, `'dark'` or `'system'`. */
  preference: ThemePreference;
  /** The theme of `mode`, with the provider's `themeOverrides` applied. */
  theme: AppTheme;
  /** Pins the preference to a mode (persisted; a storage failure is logged and rolled back). */
  setMode: (mode: ThemeMode) => void;
  /** Sets the preference, `'system'` included (persisted like `setMode`). */
  setPreference: (preference: ThemePreference) => void;
  /** Pins the opposite of the current `mode`, leaving `'system'`. */
  toggleMode: () => void;
  /** Same function as `toggleMode`. */
  toggleTheme: () => void;
};

/**
 * Theme state of the app. `TempestProvider` (and `AppProviders`) provide it;
 * without a provider it holds the light theme with `'system'` preference and
 * no-op setters. Read it with {@link useTheme} or {@link useThemeMode}; use
 * the context directly only to provide a value of your own (e.g. in tests).
 */
export const ThemeModeContext = createContext<ThemeContextValue>({
  mode: 'light',
  preference: 'system',
  theme: themes.light,
  setMode: () => {},
  setPreference: () => {},
  toggleMode: () => {},
  toggleTheme: () => {},
});

/**
 * The current {@link AppTheme} (colors, spacing, radius, typography).
 *
 * @returns The theme of the nearest `TempestProvider`, or the light theme without one.
 *
 * @example
 * const theme = useTheme();
 * <View style={{ backgroundColor: theme.colors.surface, padding: theme.spacing.md }} />
 */
export function useTheme(): AppTheme {
  return useContext(ThemeModeContext).theme;
}

/**
 * The theme mode, the stored preference and their setters.
 *
 * @returns The whole {@link ThemeContextValue}.
 *
 * @example
 * const { mode, toggleMode, setPreference } = useThemeMode();
 * <Switch checked={mode === 'dark'} onChange={toggleMode} label="Modo escuro" />
 */
export function useThemeMode(): ThemeContextValue {
  return useContext(ThemeModeContext);
}
