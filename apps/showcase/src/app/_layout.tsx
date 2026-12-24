import { type Href, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { AppProviders, useTheme, useUserPreferences } from 'tempest-react-native-sdk';
import { BootScreen } from 'tempest-react-native-sdk/layouts';

void SplashScreen.preventAutoHideAsync();

/**
 * Root stack gated on the persisted onboarding flag.
 *
 * `Stack.Protected` is the single redirect mechanism: while
 * `hasCompletedOnboarding` is `false`, the guarded screens are unreachable and
 * Expo Router sends the user to `redirectTo` (the `onboarding` route name, per
 * the SDK 58 docs). An extra imperative `router.replace` here would race with
 * the guard. The stack only mounts once preferences are hydrated, so the
 * guard never runs against the default `false` value.
 *
 * Until then the native splash stays up (`preventAutoHideAsync` runs at module
 * scope, as the SDK 58 `expo-splash-screen` docs recommend) and the themed
 * {@link BootScreen} is rendered underneath, so the web (which has no native
 * splash) shows the theme background and a spinner instead of a blank page.
 * `SplashScreen.hide()` runs right after hydration, when real content is ready.
 */
function RootNavigator() {
  const theme = useTheme();
  const { isHydrated, hasCompletedOnboarding } = useUserPreferences();

  useEffect(() => {
    if (isHydrated) SplashScreen.hide();
  }, [isHydrated]);

  if (!isHydrated) {
    return <BootScreen />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected
        guard={hasCompletedOnboarding}
        redirectTo={'onboarding' as Href}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="components/[slug]"
          options={{
            headerShown: true,
            title: '',
            headerShadowVisible: false,
            headerStyle: { backgroundColor: theme.colors.background },
            headerTintColor: theme.colors.text,
            headerBackButtonDisplayMode: 'minimal',
          }}
        />
        <Stack.Screen
          name="camera"
          options={{
            headerShown: false,
            presentation: 'fullScreenModal',
          }}
        />
      </Stack.Protected>
      <Stack.Screen name="onboarding" options={{ headerShown: false }} />
    </Stack>
  );
}

/**
 * Root layout: mounts {@link AppProviders} once around the gated navigator.
 */
export default function RootLayout() {
  return (
    <AppProviders>
      <RootNavigator />
    </AppProviders>
  );
}
