import { Stack } from 'expo-router';

import { AppProviders } from '@/core/providers/AppProviders';
import { useTheme } from '@/shared/hooks';

function RootNavigator() {
  const theme = useTheme();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="details"
        options={{
          headerShown: true,
          title: '',
          headerShadowVisible: false,
          headerTitleAlign: 'center',
          headerTintColor: theme.colors.text,
          headerStyle: {
            backgroundColor: theme.colors.background,
          },
          contentStyle: {
            backgroundColor: theme.colors.background,
          },
        }}
      />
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
