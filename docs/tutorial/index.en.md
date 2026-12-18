# First app

Welcome to the tutorial! 🎉 Over these pages you will build a **to-do app** that runs on
Android, iOS and the web. Each page adds **one** new idea and assumes only what the
previous ones showed, so follow them in order.

On this first page you set up the skeleton: the root layout with the SDK providers and a
screen that already reads the theme.

!!! info "Before you start"
    You need an Expo SDK 58 app with the package and the required peers installed. If
    you haven't done that yet, go through [Installation](../installation.md).

## Create the app

```bash
npx create-expo-app@latest todos
cd todos
npm install tempest-react-native-sdk
npx expo install react-native-safe-area-context react-native-gesture-handler react-native-svg @react-native-async-storage/async-storage expo-router expo-localization expo-status-bar expo-image-picker expo-image expo-clipboard expo-web-browser @solar-icons/react-native
```

In Expo Router, every file inside `src/app/` is a screen. Delete the template's example
routes and keep only the two files from this page.

!!! tip "`src/app/` or `app/`?"
    Current Expo templates put routes in `src/app/`. If your project uses `app/` at the
    root, just change the path: the file contents are the same.

## The root layout

Create `src/app/_layout.tsx`:

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';

import { AppProviders } from 'tempest-react-native-sdk';

export default function RootLayout() {
  return (
    <AppProviders>
      <Stack screenOptions={{ headerShown: false }} />
    </AppProviders>
  );
}
```

That's it. Piece by piece:

- `AppProviders` comes from the package **root** (`tempest-react-native-sdk`). It mounts,
  once, everything the rest of the SDK needs.
- `Stack` is the Expo Router stack navigator. It sits **inside** `AppProviders`, so every
  screen has access to the theme, the preferences and the rest.

### What `AppProviders` mounts

From the outside in:

1. **`QueryProvider`**: the data cache you use on the
   [Data with /http and /query](data.md) page. Pass `query={false}` if the app already
   mounts its own.
2. **`TempestProvider`**: theme, user preferences (saved on the device), camera adapter
   and the `react-native-gesture-handler` and `react-native-safe-area-context` roots.
3. **Navigation bridge**: the Expo Router theme and the status bar style follow the SDK
   theme automatically.
4. **`ToastProvider`**: lets any screen show toasts with `useToast`.

Two layers are optional and only mount when you configure them: `i18n={{ messages }}` and
`errorBoundary={{ fallback }}`.

??? note "Without `AppProviders`: just `TempestProvider`"
    `TempestProvider` is the theme and preferences layer, with no query client, no toasts
    and no Expo Router bridge. Use it when you want to mount each layer by hand:

    ```tsx title="src/app/_layout.tsx"
    import { Stack } from 'expo-router';

    import { TempestProvider } from 'tempest-react-native-sdk';

    export default function RootLayout() {
      return (
        <TempestProvider initialThemePreference="system">
          <Stack screenOptions={{ headerShown: false }} />
        </TempestProvider>
      );
    }
    ```

## The first screen

Create `src/app/index.tsx`:

```tsx title="src/app/index.tsx"
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from 'tempest-react-native-sdk';

export default function TasksScreen() {
  const theme = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={[theme.typography.title, { color: theme.colors.text }]}>My tasks</Text>
      <Text style={[theme.typography.default, { color: theme.colors.textSecondary }]}>
        Nothing here yet.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
```

`useTheme()` returns the **resolved** theme (light or dark) of the nearest provider:
colors (`theme.colors`), spacing (`theme.spacing`), radii (`theme.radius`) and the type
scale (`theme.typography`).

## Run it

```bash
npx expo start
```

Open it on Android, on iOS, or press `w` for the web. Switch the system theme to dark and
watch the screen follow along. 🌙

!!! check "Did it work?"
    You should see "My tasks" centered, with background and text in the theme colors.

## Recap

- `AppProviders` goes in the root `_layout.tsx`, around the navigator.
- It mounts the query client, theme, preferences, Expo Router bridge and toasts.
- `useTheme()` gives you colors, spacing, radii and typography.

On the next page you customize the theme and add a dark mode button: [Theme](theme.md).
