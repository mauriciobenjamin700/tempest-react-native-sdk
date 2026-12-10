import { ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type PropsWithChildren, useMemo } from 'react';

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

export function AppProviders({ children, ...tempestProps }: AppProvidersProps) {
  return (
    <TempestProvider {...tempestProps}>
      <NavigationThemeBridge>{children}</NavigationThemeBridge>
    </TempestProvider>
  );
}
