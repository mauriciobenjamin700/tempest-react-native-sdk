import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type PropsWithChildren, useCallback, useMemo, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeModeContext } from '@/shared/hooks';
import { themes, type ThemeMode } from '@/styles';

export function AppProviders({ children }: PropsWithChildren) {
  const [mode, setMode] = useState<ThemeMode>('light');

  const toggleMode = useCallback(() => {
    setMode((current) => (current === 'light' ? 'dark' : 'light'));
  }, []);

  const appTheme = themes[mode];

  const themeContextValue = useMemo(
    () => ({
      mode,
      theme: appTheme,
      setMode,
      toggleMode,
    }),
    [mode, appTheme, toggleMode]
  );

  const navigationTheme = useMemo(() => {
    const base = mode === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: appTheme.colors.accent,
        background: appTheme.colors.background,
        card: appTheme.colors.background,
        text: appTheme.colors.text,
        border: 'transparent',
        notification: appTheme.colors.accent,
      },
    };
  }, [mode, appTheme]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeModeContext.Provider value={themeContextValue}>
          <ThemeProvider value={navigationTheme}>
            <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
            {children}
          </ThemeProvider>
        </ThemeModeContext.Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
