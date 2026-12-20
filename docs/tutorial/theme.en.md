# Theme

Your app already follows the system light/dark mode. Now you will give it your **brand
color**, organize styles with `useStyles` and add a button to switch modes. 🎨

## The brand color

Pass `theme` to `AppProviders` in the root layout:

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';

import { AppProviders, type AppProvidersThemeOptions } from 'tempest-react-native-sdk';

const THEME: AppProvidersThemeOptions = {
  defaultTheme: 'system',
  themeOverrides: {
    light: { primary: '#7c3aed', radius: 'lg' },
    dark: { primary: '#a78bfa', radius: 'lg' },
  },
};

export default function RootLayout() {
  return (
    <AppProviders theme={THEME}>
      <Stack screenOptions={{ headerShown: false }} />
    </AppProviders>
  );
}
```

- `defaultTheme` is the initial preference (`'light'`, `'dark'` or `'system'`) while the
  user has not chosen anything yet.
- `themeOverrides.light` and `themeOverrides.dark` customize each scheme. Here we use the
  web `tempest-react-sdk` shape: `primary` generates the whole color ramp (hover, pressed,
  soft variants, text on the color) with checked contrast, and `radius` picks a corner
  preset (`'none'`, `'sm'`, `'md'`, `'lg'`, `'xl'`, `'full'`).

!!! tip "Declare the theme outside the component"
    The provider recomputes the theme when the overrides object changes identity. A
    module-level constant (like `THEME` above) avoids recomputing on every render.

??? info "Fine-tuning, token by token"
    `themeOverrides` also accepts the native shape, which overrides exact tokens:

    ```tsx title="src/app/_layout.tsx"
    import { Stack } from 'expo-router';

    import { AppProviders, type AppProvidersThemeOptions } from 'tempest-react-native-sdk';

    const THEME: AppProvidersThemeOptions = {
      themeOverrides: {
        light: { colors: { accent: '#0f766e', background: '#f8fafc' }, spacing: { lg: 20 } },
        dark: { colors: { accent: '#5eead4' } },
      },
    };

    export default function RootLayout() {
      return (
        <AppProviders theme={THEME}>
          <Stack screenOptions={{ headerShown: false }} />
        </AppProviders>
      );
    }
    ```

    Both shapes can live in the same object: the web options are applied first and the
    native tokens win.

??? info "`createTheme` outside the provider"
    `createTheme('dark', { primary: '#7c3aed' })` returns a full `AppTheme` for one scheme;
    `createTheme({ primary: '#7c3aed' })` returns `{ light, dark }`. Handy to generate
    colors outside React (a splash, an icon, a test).

## Styles with `useStyles`

Writing inline styles with `theme.colors...` everywhere gets old. The SDK pattern is a
**style factory** that receives the theme:

```tsx title="src/app/index.tsx"
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useStyles, useThemeMode, type AppTheme } from 'tempest-react-native-sdk';

export default function TasksScreen() {
  const styles = useStyles(createStyles);
  const { mode, toggleMode } = useThemeMode();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My tasks</Text>
      <Text style={styles.subtitle}>Nothing here yet.</Text>
      <Pressable style={styles.toggle} onPress={toggleMode}>
        <Text style={styles.toggleLabel}>{mode === 'dark' ? 'Light mode' : 'Dark mode'}</Text>
      </Pressable>
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      backgroundColor: theme.colors.background,
    },
    title: { ...theme.typography.title, color: theme.colors.text },
    subtitle: { ...theme.typography.default, color: theme.colors.textSecondary },
    toggle: {
      marginTop: theme.spacing.lg,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.primary,
    },
    toggleLabel: { ...theme.typography.smallBold, color: theme.colors.textOnPrimary },
  });
```

Piece by piece:

- `createStyles` is a plain function, `(theme: AppTheme) => StyleSheet.create({...})`,
  declared **outside** the component.
- `useStyles(createStyles)` calls the factory with the current theme and caches the
  result per theme. Switching from light to dark builds the new styles once; later
  renders reuse them.
- `useThemeMode()` returns the mode controls: `mode` (the resolved scheme), `preference`
  (`'light' | 'dark' | 'system'`), `setMode`, `setPreference` and `toggleMode`.

!!! warning "Don't declare the factory inside the component"
    The cache uses the function identity. A factory created on every render never hits
    the cache and rebuilds the styles every time.

!!! note "The preference is saved"
    `toggleMode` writes the choice to the device. Close and reopen the app: the chosen
    mode is still there. You will see how that works in
    [Preferences and storage](preferences.md).

!!! tip "Android navigation bar (MIUI/HyperOS and edge-to-edge)"
    Edge-to-edge is enabled by default on Android 15/16. `AppProviders` automatically
    syncs the navigation bar button style and root window background when the optional
    peers `expo-navigation-bar` and `expo-system-ui` are installed. For 3-button
    navigation without the default system scrim, add the config plugin
    `["expo-navigation-bar", { "enforceContrast": false }]` to `app.json`.

## The tokens

The most used names:

| Group | Tokens |
| --- | --- |
| `theme.colors` | `background`, `surface`, `surfaceSubtle`, `border`, `text`, `textSecondary`, `textMuted`, `primary` (= `accent`), `textOnPrimary`, `success`, `warning`, `danger` and the `*Tint` variants |
| `theme.spacing` | `xs` 4 · `sm` 8 · `md` 12 · `lg` 16 · `xl` 24 · `xxl` 32 · `xxxl` 48 |
| `theme.radius` | `xs` · `sm` · `md` · `lg` · `xl` · `2xl` · `full` |
| `theme.typography` | `caption`, `small`, `smallBold`, `default`, `heading`, `subtitle`, `title` |

The web `tempest-react-sdk` color names (`bg`, `surface2`, `primarySoft`,
`primaryOnSoft`, ...) also exist on `theme.colors`, so the code reads the same on both
platforms.

## Recap

- `AppProviders theme={{ defaultTheme, themeOverrides }}` customizes light and dark.
- `primary` generates the whole color ramp; native tokens tweak exact values.
- `useStyles(factory)` with the factory outside the component: styles cached per theme.
- `useThemeMode()` reads and switches the mode, and the choice is saved.

Next: [First screen with /ui](first-screen.md), where the ready-made components come in.
