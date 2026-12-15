import { ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type PropsWithChildren, useMemo } from 'react';

import { ToastProvider } from '@/shared/components/ui';
import { useTheme } from '@/shared/hooks';

import {
  createNavigationTheme,
  TempestProvider,
  type TempestProviderProps,
} from './TempestProvider';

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
 * Root providers of the showcase app: `TempestProvider`, the navigation
 * theme bridge and a screen-wide `ToastProvider` (bottom-center), so every
 * screen and demo can call `useToast` and the stack is positioned against
 * the whole screen rather than the component that happens to mount it.
 */
export function AppProviders({ children, ...tempestProps }: AppProvidersProps) {
  return (
    <TempestProvider {...tempestProps}>
      <NavigationThemeBridge>
        <ToastProvider position="bottom-center">{children}</ToastProvider>
      </NavigationThemeBridge>
    </TempestProvider>
  );
}
