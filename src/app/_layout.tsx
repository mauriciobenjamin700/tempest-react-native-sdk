import { type Href, Stack } from 'expo-router';

import { AppProviders } from '@/core/providers/AppProviders';
import { useTheme } from '@/shared/hooks';
import { useUserPreferences } from '@/store';

/**
 * Root stack gated on the persisted onboarding flag.
 *
 * `Stack.Protected` is the single redirect mechanism: while
 * `hasCompletedOnboarding` is `false`, the guarded screens are unreachable and
 * Expo Router sends the user to `redirectTo` (the `onboarding` route name, per
 * the SDK 58 docs). An extra imperative `router.replace` here would race with
 * the guard. Nothing renders until preferences are hydrated, so the guard
 * never runs against the default `false` value.
 */
function RootNavigator() {
  const theme = useTheme();
  const { isHydrated, hasCompletedOnboarding } = useUserPreferences();

  if (!isHydrated) {
    return null;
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
      </Stack.Protected>
      <Stack.Screen name="onboarding" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AppProviders>
      <RootNavigator />
    </AppProviders>
  );
}
