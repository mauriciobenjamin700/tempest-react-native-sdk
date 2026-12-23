import { type PropsWithChildren, useCallback, useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { type Metrics, SafeAreaProvider } from 'react-native-safe-area-context';

import { CameraContext } from '../../shared/hooks/useCamera';
import { ThemeModeContext } from '../../shared/hooks/useTheme';
import { notifyUserActivity } from '../../shared/hooks/useIdle';
import { useColorScheme } from '../../shared/hooks/useColorScheme';
import { createExpoImagePickerAdapter } from '../../services/camera/expoImagePickerAdapter';
import { type CameraAdapter } from '../../services/camera/types';
import type { StorageAdapter } from '../../storage/types';
import {
  UserPreferencesProvider,
  useUserPreferences,
  type UserProfile,
} from '../../store/preferences';
import {
  createTheme,
  type AppTheme,
  type ThemeMode,
  type ThemePreference,
} from '../../styles/theme';
import { ThemeOverridesContext, type ThemeOverridesByMode } from './themeOverridesContext';

type NavigationFontStyle = {
  fontFamily: string;
  fontWeight:
    | 'normal'
    | 'bold'
    | '100'
    | '200'
    | '300'
    | '400'
    | '500'
    | '600'
    | '700'
    | '800'
    | '900';
};

export type NavigationTheme = {
  dark: boolean;
  colors: {
    primary: string;
    background: string;
    card: string;
    text: string;
    border: string;
    notification: string;
  };
  fonts: {
    regular: NavigationFontStyle;
    medium: NavigationFontStyle;
    bold: NavigationFontStyle;
    heavy: NavigationFontStyle;
  };
};

export type TempestProviderProps = PropsWithChildren<{
  storage?: StorageAdapter;
  camera?: CameraAdapter;
  initialThemePreference?: ThemePreference;
  themeOverrides?: ThemeOverridesByMode;
  defaultProfile?: UserProfile;
  /**
   * Frame and insets the safe-area provider starts with, forwarded to
   * `SafeAreaProvider`'s `initialMetrics`. Leave it out in apps: the native
   * module measures them. Tests need it, since Jest has no native module and
   * `SafeAreaProvider` renders nothing until it gets metrics;
   * `createTempestWrapper` passes a default.
   */
  safeAreaInitialMetrics?: Metrics | null;
}>;

const WEB_FONT_STACK =
  'system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol"';

const DEFAULT_NAVIGATION_FONTS: NavigationTheme['fonts'] = Platform.select({
  web: {
    regular: { fontFamily: WEB_FONT_STACK, fontWeight: '400' },
    medium: { fontFamily: WEB_FONT_STACK, fontWeight: '500' },
    bold: { fontFamily: WEB_FONT_STACK, fontWeight: '600' },
    heavy: { fontFamily: WEB_FONT_STACK, fontWeight: '700' },
  },
  ios: {
    regular: { fontFamily: 'System', fontWeight: '400' },
    medium: { fontFamily: 'System', fontWeight: '500' },
    bold: { fontFamily: 'System', fontWeight: '600' },
    heavy: { fontFamily: 'System', fontWeight: '700' },
  },
  default: {
    regular: { fontFamily: 'sans-serif', fontWeight: 'normal' },
    medium: { fontFamily: 'sans-serif-medium', fontWeight: 'normal' },
    bold: { fontFamily: 'sans-serif', fontWeight: '600' },
    heavy: { fontFamily: 'sans-serif', fontWeight: '700' },
  },
});

/**
 * Map an {@link AppTheme} to a React Navigation theme, for the
 * `ThemeProvider` that `expo-router` re-exports from React Navigation:
 * `primary` and `notification` take the accent, `background` and `card` the
 * background, borders are transparent, and fonts are the platform system font.
 *
 * @param appTheme - Usually `useTheme()`.
 * @returns The navigation theme.
 *
 * @example
 * const theme = useTheme();
 * <ThemeProvider value={createNavigationTheme(theme)}><Stack /></ThemeProvider>
 */
export function createNavigationTheme(appTheme: AppTheme): NavigationTheme {
  return {
    dark: appTheme.mode === 'dark',
    colors: {
      primary: appTheme.colors.accent,
      background: appTheme.colors.background,
      card: appTheme.colors.background,
      text: appTheme.colors.text,
      border: 'transparent',
      notification: appTheme.colors.accent,
    },
    fonts: DEFAULT_NAVIGATION_FONTS,
  };
}

/**
 * Logs a failed theme preference write.
 *
 * `setThemePreference` rolls the preference back and rejects when storage
 * fails; the theme setters below are fire-and-forget, so they attach this
 * handler to avoid an unhandled promise rejection.
 */
function reportThemePersistError(error: unknown): void {
  console.warn('[TempestProvider] Failed to persist theme preference.', error);
}

function ThemeModeBridge({
  children,
  themeOverrides,
}: PropsWithChildren<{
  themeOverrides?: TempestProviderProps['themeOverrides'];
}>) {
  const systemColorScheme = useColorScheme();
  const { themePreference, setThemePreference } = useUserPreferences();

  const mode: ThemeMode =
    themePreference === 'system'
      ? systemColorScheme === 'dark'
        ? 'dark'
        : 'light'
      : themePreference;

  const lightOverrides = themeOverrides?.light;
  const darkOverrides = themeOverrides?.dark;

  const theme = useMemo(
    () => createTheme(mode, mode === 'dark' ? darkOverrides : lightOverrides),
    [mode, lightOverrides, darkOverrides]
  );

  const setMode = useCallback(
    (nextMode: ThemeMode) => {
      setThemePreference(nextMode).catch(reportThemePersistError);
    },
    [setThemePreference]
  );

  const setPreference = useCallback(
    (nextPreference: ThemePreference) => {
      setThemePreference(nextPreference).catch(reportThemePersistError);
    },
    [setThemePreference]
  );

  const toggleMode = useCallback(() => {
    setThemePreference(mode === 'light' ? 'dark' : 'light').catch(
      reportThemePersistError
    );
  }, [mode, setThemePreference]);

  const contextValue = useMemo(
    () => ({
      mode,
      preference: themePreference,
      theme,
      setMode,
      setPreference,
      toggleMode,
      toggleTheme: toggleMode,
    }),
    [mode, themePreference, theme, setMode, setPreference, toggleMode]
  );

  return (
    <ThemeOverridesContext.Provider value={themeOverrides}>
      <ThemeModeContext.Provider value={contextValue}>
        <View
          onTouchStart={notifyUserActivity}
          style={[styles.root, { backgroundColor: theme.colors.background }]}>
          {children}
        </View>
      </ThemeModeContext.Provider>
    </ThemeOverridesContext.Provider>
  );
}

/**
 * Root provider of the SDK: gesture handler root, safe-area context, camera
 * adapter, persisted user preferences and the theme (light/dark/system with
 * overrides). Mount it once, around the app's navigator. Its root view
 * reports every touch to `useIdle` (`notifyUserActivity`), so idle detection
 * needs no wiring on Android and iOS.
 *
 * @param props See {@link TempestProviderProps}.
 * @returns The provider tree around `children`.
 */
export function TempestProvider({
  children,
  storage,
  camera,
  initialThemePreference,
  themeOverrides,
  defaultProfile,
  safeAreaInitialMetrics,
}: TempestProviderProps) {
  const resolvedCamera = useMemo<CameraAdapter>(
    () => camera ?? createExpoImagePickerAdapter(),
    [camera]
  );

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider initialMetrics={safeAreaInitialMetrics}>
        <CameraContext.Provider value={resolvedCamera}>
          <UserPreferencesProvider
            storage={storage}
            initialThemePreference={initialThemePreference}
            defaultProfile={defaultProfile}>
            <ThemeModeBridge themeOverrides={themeOverrides}>
              {children}
            </ThemeModeBridge>
          </UserPreferencesProvider>
        </CameraContext.Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
