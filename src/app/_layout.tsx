import { type Href, Stack, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';

import { AppProviders } from '@/core/providers/AppProviders';
import { useTheme } from '@/shared/hooks';
import { useUserPreferences } from '@/store';

function RootNavigator() {
  const router = useRouter();
  const segments = useSegments();
  const theme = useTheme();
  const { isHydrated, hasCompletedOnboarding } = useUserPreferences();

  const inOnboarding = segments[0] === 'onboarding';

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    if (!hasCompletedOnboarding && !inOnboarding) {
      router.replace('/onboarding' as Href);
    }
  }, [hasCompletedOnboarding, inOnboarding, isHydrated, router]);

  if (!isHydrated) {
    return null;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected
        guard={hasCompletedOnboarding}
        redirectTo={'/onboarding' as Href}>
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
