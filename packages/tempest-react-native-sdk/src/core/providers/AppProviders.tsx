import { ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type PropsWithChildren, type ReactNode, useEffect, useMemo } from 'react';

import {
  ErrorBoundary,
  type ErrorBoundaryProps,
} from '../../services/error-boundary/ErrorBoundary';
import { I18nProvider, type I18nProviderProps } from '../../services/i18n/I18nProvider';
import { QueryProvider, type QueryProviderProps } from '../../services/query/QueryProvider';
import { ToastProvider, type ToastProviderProps } from '../../shared/components/ui/Toast';
import { useTheme } from '../../shared/hooks/useTheme';
import type { ThemePreference } from '../../styles/theme';

import {
  createNavigationTheme,
  TempestProvider,
  type TempestProviderProps,
} from './TempestProvider';
import { syncSystemBars } from './systemBars';

/**
 * Theme config of {@link AppProviders}, the native counterpart of the web
 * `ThemeProviderProps`.
 *
 * - `defaultTheme` is the initial preference when nothing is stored, as on
 *   the web (default `"system"`); it feeds `TempestProvider`'s
 *   `initialThemePreference`.
 * - `themeOverrides` customizes the light and dark themes built by
 *   `createTheme`.
 *
 * Divergence: the web `storageKey`, `target`, `attribute` and `themeColor`
 * write to `localStorage` and the DOM. Natively the preference is persisted by
 * the `storage` adapter passed to {@link AppProviders}, and the status bar and
 * the Expo Router navigation theme follow the resolved theme automatically.
 */
export interface AppProvidersThemeOptions {
  defaultTheme?: ThemePreference;
  themeOverrides?: TempestProviderProps['themeOverrides'];
}

/**
 * Props of {@link AppProviders}: the non-theme `TempestProvider` props
 * (`storage`, `camera`, `defaultProfile`) plus the web SDK composition props.
 */
export interface AppProvidersProps
  extends Pick<TempestProviderProps, 'storage' | 'camera' | 'defaultProfile'> {
  children: ReactNode;
  /**
   * Query client config. Enabled by default with the SDK defaults; pass
   * `false` to opt out (e.g. the app already mounts its own `QueryProvider`).
   */
  query?: Omit<QueryProviderProps, 'children'> | false;
  /**
   * Theme config. Enabled by default; pass `false` when the app already mounts
   * its own `TempestProvider` above (then `storage`, `camera` and
   * `defaultProfile` are ignored).
   */
  theme?: AppProvidersThemeOptions | false;
  /** i18n config. Opt-in: provide `messages` (and optionally `locale`). */
  i18n?: Omit<I18nProviderProps, 'children'>;
  /** Top-level error boundary. Opt-in: provide a `fallback` to wrap the tree. */
  errorBoundary?: Omit<ErrorBoundaryProps, 'children'>;
  /**
   * Config of the screen-wide `ToastProvider`, e.g.
   * `{ showAccentBorder: false }` to drop the colored left accent of every
   * toast. `position` defaults to `"bottom-center"` here. Native-only: the
   * web `AppProviders` has no toast layer.
   */
  toast?: Omit<ToastProviderProps, 'children'>;
}

/**
 * Syncs the Expo Router navigation theme and the status bar style with the
 * nearest Tempest theme.
 */
function NavigationThemeBridge({ children }: PropsWithChildren) {
  const theme = useTheme();

  const navigationTheme = useMemo(() => createNavigationTheme(theme), [theme]);

  useEffect(() => {
    syncSystemBars(theme.mode, theme.colors.background);
  }, [theme.mode, theme.colors.background]);

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      {children}
    </ThemeProvider>
  );
}

/**
 * Composes the Tempest app-wide providers in one place, in the web SDK order:
 * error boundary → query client → theme → i18n. Query and theme are on by
 * default; i18n and the error boundary mount only when configured. Mount it
 * once in the root `_layout.tsx`.
 *
 * The native "theme" layer is `TempestProvider` (theme, user preferences,
 * camera, gesture handler and safe area roots). Inside it the Expo Router
 * navigation theme and the status bar follow the Tempest theme, and a
 * screen-wide `ToastProvider` (bottom-center, configurable through `toast`) wraps the children, inside i18n,
 * so every screen can call `useToast` with the stack positioned against the
 * whole screen. The navigation bridge and
 * the toast stack stay mounted when `theme` is `false`, reading the outer
 * `TempestProvider`.
 *
 * The error boundary is outermost, as on the web, so its fallback renders
 * with the default light theme from the theme context.
 *
 * @example
 * <AppProviders
 *   theme={{ defaultTheme: 'system' }}
 *   errorBoundary={{ fallback: <Crash /> }}
 *   i18n={{ messages }}>
 *   <Stack />
 * </AppProviders>
 */
export function AppProviders({
  children,
  query,
  theme,
  i18n,
  errorBoundary,
  toast,
  storage,
  camera,
  defaultProfile,
}: AppProvidersProps) {
  let tree: ReactNode = (
    <ToastProvider position="bottom-center" {...toast}>
      {children}
    </ToastProvider>
  );

  if (i18n) {
    tree = <I18nProvider {...i18n}>{tree}</I18nProvider>;
  }

  tree = <NavigationThemeBridge>{tree}</NavigationThemeBridge>;

  if (theme !== false) {
    tree = (
      <TempestProvider
        storage={storage}
        camera={camera}
        defaultProfile={defaultProfile}
        initialThemePreference={theme?.defaultTheme}
        themeOverrides={theme?.themeOverrides}>
        {tree}
      </TempestProvider>
    );
  }

  if (query !== false) {
    tree = <QueryProvider {...(query || {})}>{tree}</QueryProvider>;
  }

  if (errorBoundary) {
    tree = <ErrorBoundary {...errorBoundary}>{tree}</ErrorBoundary>;
  }

  return <>{tree}</>;
}
