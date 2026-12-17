# Preferences and storage

Remember how dark mode stayed on after closing the app? That comes from the **user
preferences** that `TempestProvider` keeps on the device. On this page you fill the
settings tab with theme and user name, wait for preferences to load at boot and create a
storage key of your own. 💾

Everything here comes from the package root, with no new peers.

## What is already saved

`useUserPreferences()` returns the persisted state and the functions to change it:

| Field | What it is |
| --- | --- |
| `isHydrated` | `true` once the saved values have been read |
| `themePreference` | `'light'`, `'dark'` or `'system'` |
| `userProfile` | `{ displayName, email?, avatarUri? }` |
| `hasCompletedOnboarding` | whether the user went through onboarding |
| `setThemePreference`, `updateProfile`, `completeOnboarding`, `resetOnboarding`, `resetAll` | write to storage and return a `Promise` |

By default the storage is `AsyncStorage` (`createExpoStorage()`). If the native module is
missing, it falls back to memory instead of crashing the app.

## The settings tab

```tsx title="src/app/(tabs)/settings.tsx"
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  useStyles,
  useThemeMode,
  useUserPreferences,
  type AppTheme,
  type ThemePreference,
} from 'tempest-react-native-sdk';
import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
import {
  Button,
  Card,
  Input,
  SegmentedControl,
  ThemedText,
  useToast,
  type SegmentedControlOption,
} from 'tempest-react-native-sdk/ui';

const THEME_OPTIONS: SegmentedControlOption<ThemePreference>[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

export default function SettingsScreen() {
  const styles = useStyles(createStyles);
  const toast = useToast();
  const { preference, setPreference } = useThemeMode();
  const { userProfile, updateProfile, resetAll } = useUserPreferences();
  const [name, setName] = useState(userProfile.displayName);

  async function saveName() {
    try {
      await updateProfile({ displayName: name.trim() });
      toast.success('Name saved!');
    } catch {
      toast.error('Could not save.');
    }
  }

  async function reset() {
    await resetAll();
    setName('');
    toast.info('Preferences cleared.');
  }

  return (
    <ScreenLayout edges={['top', 'left', 'right']}>
      <ThemedText type="title">Settings</ThemedText>

      <Card>
        <View style={styles.section}>
          <ThemedText type="heading">Theme</ThemedText>
          <SegmentedControl options={THEME_OPTIONS} value={preference} onChange={setPreference} />
        </View>
      </Card>

      <Card>
        <View style={styles.section}>
          <ThemedText type="heading">Profile</ThemedText>
          <Input label="Your name" value={name} onChangeText={setName} />
          <Button label="Save name" onPress={saveName} disabled={!name.trim()} />
        </View>
      </Card>

      <Button label="Clear preferences" variant="ghost" onPress={reset} />
    </ScreenLayout>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    section: { gap: theme.spacing.md },
  });
```

- `useThemeMode().setPreference` switches **and saves** the theme preference. The
  `SegmentedControl` is typed by its values (`ThemePreference`), so an invalid value
  doesn't compile.
- `updateProfile(patch)` merges the patch into the profile and saves it. If the write
  fails, the value rolls back and the `Promise` rejects: hence the `try/catch`.
- `resetAll()` clears theme, onboarding and profile from storage.

## Waiting for hydration at boot

Reading storage takes a few milliseconds. Until then, preferences hold their default
values. To avoid flashing the wrong screen, wait for `isHydrated` in the root layout with
the `BootScreen` from `/layouts`:

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';

import {
  AppProviders,
  useUserPreferences,
  type AppProvidersThemeOptions,
} from 'tempest-react-native-sdk';
import { BootScreen } from 'tempest-react-native-sdk/layouts';

const THEME: AppProvidersThemeOptions = {
  defaultTheme: 'system',
  themeOverrides: {
    light: { primary: '#7c3aed', radius: 'lg' },
    dark: { primary: '#a78bfa', radius: 'lg' },
  },
};

const DEFAULT_PROFILE = { displayName: 'Guest' };

function RootNavigator() {
  const { isHydrated } = useUserPreferences();

  if (!isHydrated) {
    return <BootScreen label="Loading" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="new-task"
        options={{ presentation: 'modal', headerShown: true, title: 'New task' }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AppProviders theme={THEME} defaultProfile={DEFAULT_PROFILE}>
      <RootNavigator />
    </AppProviders>
  );
}
```

- `RootNavigator` is a separate component because `useUserPreferences()` must be
  **inside** `AppProviders`.
- `defaultProfile` is the profile used while the user hasn't saved one.

!!! tip "Onboarding with `Stack.Protected`"
    With `hasCompletedOnboarding` you can protect routes:
    `<Stack.Protected guard={hasCompletedOnboarding} redirectTo="onboarding">`. The
    repository showcase app does exactly that, and `/screens` ships a ready-made
    `OnboardingScreen`.

## A storage key of your own

To store your own data, use `createStorageKey(key, defaultValue, adapter)`: it serializes
to JSON, returns the default when nothing is saved and is typed.

```ts title="src/lib/storage.ts"
import { createExpoStorage, createStorageKey } from 'tempest-react-native-sdk';

const storage = createExpoStorage();

export const lastVisitKey = createStorageKey<string | null>('@todos/last-visit', null, storage);
```

And use it on any screen:

```tsx title="src/app/(tabs)/about.tsx"
import { useEffect, useState } from 'react';

import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
import { ThemedText } from 'tempest-react-native-sdk/ui';

import { lastVisitKey } from '../../lib/storage';

export default function AboutScreen() {
  const [lastVisit, setLastVisit] = useState<string | null>(null);

  useEffect(() => {
    void lastVisitKey.get().then((value) => {
      setLastVisit(value);
      void lastVisitKey.set(new Date().toISOString());
    });
  }, []);

  return (
    <ScreenLayout edges={['top', 'left', 'right']}>
      <ThemedText type="title">About</ThemedText>
      <ThemedText>
        {lastVisit ? `Last visit: ${new Date(lastVisit).toLocaleString()}` : 'First visit!'}
      </ThemedText>
    </ScreenLayout>
  );
}
```

`get()`, `set(value)` and `remove()` are async. To show this screen as a tab, add
`{ name: 'about', href: '/about', label: 'About', renderIcon: ... }` to `TABS` in
`(tabs)/_layout.tsx`.

??? info "In-memory and custom storage"
    `createMemoryStorage()` keeps everything in a `Map`: ideal for tests and for the web
    without persistence. Any object with async `getItem`, `setItem` and `removeItem` is a
    valid `StorageAdapter`; pass it as `<AppProviders storage={...}>` to change where the
    SDK preferences live (for example, an encrypted storage).

!!! check "Did it work?"
    Pick "Dark" on the settings tab, save your name and fully close the app. When you
    open it, the `BootScreen` shows for an instant and everything is back as you left it.

## Recap

- `useUserPreferences()` reads and writes theme, profile and onboarding on the device.
- Wait for `isHydrated` (with `BootScreen`) before mounting navigation.
- `createStorageKey` creates typed keys for your own data.

Last tutorial step: using what only exists on iOS or only on Android with
[Platform APIs](platform-apis.md). 🍎🤖
