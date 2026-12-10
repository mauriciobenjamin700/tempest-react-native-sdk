import { Stack } from 'expo-router';

import { AppProviders } from '@/core/providers/AppProviders';

function RootNavigator() {
  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  return (
    <AppProviders>
      <RootNavigator />
    </AppProviders>
  );
}
