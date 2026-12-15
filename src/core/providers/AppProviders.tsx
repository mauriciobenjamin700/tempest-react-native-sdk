import { ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type PropsWithChildren, useMemo } from 'react';

import { useTheme } from '@/shared/hooks';

import {
  createNavigationTheme,
  TempestProvider,
  type TempestProviderProps,
} from './TempestProvider';

/**
 * Props of {@link AppProviders}: the `TempestProvider` props (storage, camera,
 * theme preference and overrides, default profile).
 */
export type AppProvidersProps = PropsWithChildren<TempestProviderProps>;

function NavigationThemeBridge({ children }: PropsWithChildren) {
  const theme = useTheme();

  const navigationTheme = useMemo(() => createNavigationTheme(theme), [theme]);

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      {children}
    </ThemeProvider>
  );
}

/**
 * Every app-wide provider in one element: `TempestProvider` (theme, user
 * preferences, camera, gesture handler and safe area roots), the Expo Router
 * navigation theme derived from the Tempest theme, and the status bar style.
 * Mount it once in the root `_layout.tsx`.
 *
 * Divergence from `tempest-react-sdk`: the web `AppProviders` composes
 * TanStack Query, theme, i18n and an error boundary through `query`, `theme`,
 * `i18n` and `errorBoundary` props. Those modules are not ported yet, so the
 * native component takes the `TempestProvider` props directly; the composition
 * props will be added as the modules land.
 *
 * @example
 * <AppProviders initialThemePreference="system">
 *   <Stack />
 * </AppProviders>
 */
export function AppProviders({ children, ...tempestProps }: AppProvidersProps) {
  return (
    <TempestProvider {...tempestProps}>
      <NavigationThemeBridge>{children}</NavigationThemeBridge>
    </TempestProvider>
  );
}
