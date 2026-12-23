import { type ReactNode, useContext, useMemo } from 'react';

import { ThemeModeContext, type ThemeContextValue } from '../../shared/hooks/useTheme';
import { createTheme, type ThemeMode } from '../../styles/theme';
import { ThemeOverridesContext } from './themeOverridesContext';

/** Props of {@link ThemeScope}. */
export type ThemeScopeProps = {
  /** The scheme forced on the subtree. */
  mode: ThemeMode;
  children?: ReactNode;
};

/**
 * Forces a color scheme on a subtree, such as a dark banner in a light app,
 * built with the same `themeOverrides` the app passed to `TempestProvider`,
 * so the brand colors survive. `useTheme` and `useThemeMode` inside read the
 * forced `mode` and `theme`; `preference` and the setters (`setMode`,
 * `toggleMode`…) still drive the app's preference, which the scope ignores.
 * Without a `TempestProvider` it uses the base theme of that scheme.
 *
 * It paints nothing itself: give the section a background from the theme
 * (`ThemedView`, `Card`) inside the scope.
 *
 * @example
 * <ThemeScope mode="dark">
 *   <ThemedView style={{ padding: 16 }}>
 *     <ThemedText>Sempre escuro</ThemedText>
 *   </ThemedView>
 * </ThemeScope>
 */
export function ThemeScope({ mode, children }: ThemeScopeProps) {
  const parent = useContext(ThemeModeContext);
  const overrides = useContext(ThemeOverridesContext);
  const modeOverrides = mode === 'dark' ? overrides?.dark : overrides?.light;

  const theme = useMemo(() => createTheme(mode, modeOverrides), [mode, modeOverrides]);
  const value = useMemo<ThemeContextValue>(
    () => ({ ...parent, mode, theme }),
    [parent, mode, theme]
  );

  return <ThemeModeContext.Provider value={value}>{children}</ThemeModeContext.Provider>;
}
