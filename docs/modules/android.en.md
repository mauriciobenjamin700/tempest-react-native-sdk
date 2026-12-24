# Android (`/android`)

`tempest-react-native-sdk/android` holds what **only exists, or only exists faithfully, on
Android**: Material You dynamic colors, Jetpack Compose controls (through `@expo/ui`), the
Material 3 snackbar, the system toast, the Material FAB and the back button. 🤖

Every visual component here has a cross-platform sibling in `/ui` (`DatePicker`,
`ToggleGroup`, `FloatingActionButton`, `ToastProvider`). Use `/android` when you want the
**system look and behavior** on Android, and `/ui` when the same screen must look the same on
Android, iOS and web.

```tsx
import { MaterialDatePicker, useMaterialYouThemeOverrides } from 'tempest-react-native-sdk/android';
```

## Installation

The subpath uses one optional peer:

```bash
npx expo install @expo/ui
```

`@expo/ui` backs the Compose components (`MaterialDatePicker`, `MaterialChipGroup`,
`MaterialSnackbarProvider`) and the Material You colors. `MaterialFloatingActionButton`,
`showAndroidToast` and the back-button hooks only use React Native, but the entry imports
everything at once, so the peer must be installed anyway.

!!! info "Expo Go or development build"
    On Android, Expo Go already ships `@expo/ui`, so you can try it without your own build.
    In production, as always, the module goes into the EAS build. To run the emulator from
    Windows, see [Android emulator from WSL2](../wsl-android-emulator.md).

## The platform contract

Every API in this subpath follows the rule of the
[Platform contract](../advanced/platform-contract.md):

- on **Android**, it works;
- on **another platform, in development** (`__DEV__`), it throws an `Error` naming the API
  and hinting where to guard the call;
- on **another platform, in production**, components render `null`, hooks return inert
  values and functions do nothing.

The exceptions are the two Material You hooks: off Android, `useMaterialYouThemeOverrides`
returns `undefined` ("no overrides") and `useMaterialYouColors` returns `{ colors: null,
isDynamic: false }` **in development too**, so they fit a `_layout.tsx` or a screen shared
by every platform.

Since **hooks cannot be called conditionally**, the right way to use the hooks here is a
per-platform file: `_layout.android.tsx` next to `_layout.tsx`, `HomeScreen.android.tsx`
next to `HomeScreen.tsx`. Components can sit behind `Platform.OS === 'android'`. The
tutorial shows both ways in [Platform APIs](../tutorial/platform-apis.md).

### `assertAndroidPlatform`

The check every export of this subpath runs first, exposed so you can apply the same rule to
your own Android-only components:

```tsx title="src/components/AndroidOnlyBanner.tsx"
import { assertAndroidPlatform } from 'tempest-react-native-sdk/android';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function AndroidOnlyBanner() {
  if (!assertAndroidPlatform('AndroidOnlyBanner')) {
    return null;
  }
  return <ThemedText>Android only</ThemedText>;
}
```

`assertAndroidPlatform(symbol: string): boolean` returns `true` on Android, throws an
`Error` in `__DEV__` on other platforms and returns `false` in production.

## Material You

Since Android 12, the system generates a Material 3 palette from the user's wallpaper. These
APIs read that palette through `@expo/ui`'s `getMaterialColors` and convert it into the SDK
theme.

### `useMaterialYouThemeOverrides`

Makes **the whole SDK** follow the wallpaper colors: it returns light and dark overrides in
the shape of the `themeOverrides` of `AppProviders`/`TempestProvider`.

```tsx title="src/app/_layout.android.tsx"
import { Stack } from 'expo-router';

import { AppProviders } from 'tempest-react-native-sdk';
import { useMaterialYouThemeOverrides } from 'tempest-react-native-sdk/android';

export default function RootLayoutAndroid() {
  const overrides = useMaterialYouThemeOverrides();

  return (
    <AppProviders theme={{ defaultTheme: 'system', themeOverrides: overrides }}>
      <Stack screenOptions={{ headerShown: false }} />
    </AppProviders>
  );
}
```

You can also call it straight from the shared `_layout.tsx`: off Android it returns
`undefined`, in development too, and the provider keeps the default theme. The hook needs no theme context, so it can be
called **above** the provider, as in the example.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `seedColor` | `ColorValue` | — | Seed of a generated palette. With it, the palette comes from the seed on every Android version, not from the wallpaper. |
| `contrastLevel` | `number` | `0` | Contrast of the seeded palette, from `-1` to `1`. |

Returns `MaterialYouThemeOverrides` (`{ light: ThemeOverrides; dark: ThemeOverrides }`) on
Android, or `undefined` elsewhere, in development and production alike (the provider treats
it as "no overrides").

With a brand seed instead of the wallpaper:

```tsx title="src/app/_layout.android.tsx"
import { Stack } from 'expo-router';

import { AppProviders } from 'tempest-react-native-sdk';
import { useMaterialYouThemeOverrides } from 'tempest-react-native-sdk/android';

export default function RootLayoutSeed() {
  const overrides = useMaterialYouThemeOverrides({ seedColor: '#7c3aed', contrastLevel: 0.5 });

  return (
    <AppProviders theme={{ themeOverrides: overrides }}>
      <Stack screenOptions={{ headerShown: false }} />
    </AppProviders>
  );
}
```

!!! info "What changes and what does not"
    Background, surfaces, borders, text, `primary`/`accent` and the `danger` tokens come from
    Material 3 roles. `success`, `warning` and their tints have no Material 3 role, so they
    keep the Tempest palette.

### `useMaterialYouColors`

Reads the raw palette, for when you want the Material 3 colors without swapping the whole
theme:

```tsx title="src/components/WallpaperSwatches.tsx"
import { View } from 'react-native';

import { createTheme } from 'tempest-react-native-sdk';
import { materialColorsToThemeOverrides, useMaterialYouColors } from 'tempest-react-native-sdk/android';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function WallpaperSwatches() {
  const { colors, isDynamic } = useMaterialYouColors({ colorScheme: 'dark' });
  if (!colors) {
    return null;
  }
  const darkTheme = createTheme('dark', materialColorsToThemeOverrides(colors));

  return (
    <View style={{ gap: 8 }}>
      <ThemedText>{isDynamic ? 'Wallpaper colors' : 'Material 3 baseline palette'}</ThemedText>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['primary', 'secondary', 'tertiary', 'error'] as const).map((role) => (
          <View key={role} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors[role] }} />
        ))}
      </View>
      <ThemedText type="caption">Generated theme background: {darkTheme.colors.background}</ThemedText>
    </View>
  );
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `colorScheme` | `'light' \| 'dark'` | system appearance | Which palette to read. |
| `seedColor` | `ColorValue` | — | Seed of a generated palette, as above. |
| `contrastLevel` | `number` | `0` | Contrast of the seeded palette, from `-1` to `1`. |

| Return | Type | Description |
| --- | --- | --- |
| `colors` | `MaterialColors \| null` | Material 3 palette (`#RRGGBBAA`), or `null` off Android (in development too: the hook does not throw). |
| `isDynamic` | `boolean` | `true` when the palette comes from the wallpaper (Android 12+ and no `seedColor`). `false` is the seed palette or the Material 3 baseline. |

!!! warning "Not live"
    The palette is read synchronously and memoized per scheme/seed/contrast. A wallpaper
    change only shows up on the next appearance change or remount.

### `materialColorsToThemeOverrides`

`materialColorsToThemeOverrides(colors: MaterialColors): ThemeOverrides` is the pure
conversion behind the hook above: it takes a Material 3 palette (from `useMaterialYouColors`
or `@expo/ui`'s `getMaterialColors`) and returns `{ colors: ... }` ready for
`createTheme(mode, overrides)`. It is the only API in this subpath that does **not** check
the platform, so it works in tests and on the server.

## `MaterialDatePicker`

The **inline** Material 3 date or time picker (Jetpack Compose `DatePicker`/`TimePicker`
through `@expo/ui`), with the web `DatePicker` API: `value` is a controlled string.

```tsx title="src/screens/BirthdayField.tsx"
import { useState } from 'react';
import { View } from 'react-native';

import { MaterialDatePicker } from 'tempest-react-native-sdk/android';

export function BirthdayField() {
  const [birthday, setBirthday] = useState('');
  const [alarm, setAlarm] = useState('07:30');

  return (
    <View style={{ gap: 16 }}>
      <MaterialDatePicker
        label="Birthday"
        value={birthday}
        onChange={setBirthday}
        max="2026-12-31"
        required
        helperText="We use it to say happy birthday"
      />
      <MaterialDatePicker label="Alarm" mode="time" value={alarm} onChange={setAlarm} is24Hour />
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | — | `YYYY-MM-DD` in `date` mode; `HH:mm` or `HH:mm:ss` in `time` mode (always emits `HH:mm`); or `''`. |
| `onChange` | `(value: string) => void` | — | Receives the picked value. |
| `mode` | `'date' \| 'time'` | `'date'` | Picker mode. |
| `label` | `string` | — | Label above the picker. |
| `helperText` | `string` | — | Helper text; replaced by `error` when set. |
| `error` | `string` | — | Error message (also paints the picker with `danger`). |
| `min` | `string` | — | Lower bound `YYYY-MM-DD` (`date` mode only). |
| `max` | `string` | — | Upper bound `YYYY-MM-DD` (`date` mode only). |
| `is24Hour` | `boolean` | device setting | 24-hour clock in `time` mode. Android-only extra. |
| `placeholder` | `string` | `tempest.materialDatePicker.selectDate` / `.selectTime` (`'Selecionar data'` / `'Selecionar horário'`) | Label of the button shown while `value` is empty. Android-only extra. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the empty-state button. Android-only extra. See [i18n](i18n.md#how-sdk-components-pick-their-language). |
| `required` | `boolean` | `false` | Marks the label as required. |
| `disabled` | `boolean` | `false` | Disables the picker. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

!!! warning "An empty value becomes a button"
    The Compose picker cannot show "no selection" (`@expo/ui` falls back to "now") and
    Material 3 does not report a tap on the already-selected day. So, with `value=""`, the
    component shows a **button** with the `placeholder`. Pressing it calls `onChange` with
    today (clamped into `min`/`max`) or the current time, and the picker opens on that value.
    If the parent resets `value` to `''`, the button comes back. The default `placeholder` is
    Portuguese: pass your own in other languages.

The component is controlled: a `value` that differs from the last pick (a parent change, a
reset, a rejected pick) remounts the picker on it. The selection the native picker reports
on mount is never forwarded. While `disabled`, a selection made anyway (for example through a
TalkBack action) is not forwarded.

!!! info "Web difference"
    Only `date` and `time`: Material 3 has no `datetime-local` or `month` picker. The picker
    is inline (not a field that opens a dialog). `wrapperClassName` becomes `style`.

## `MaterialChipGroup`

A group of Material 3 **filter chips** (Compose `FilterChip`), the native take on the web
`ToggleGroup`. Works controlled (`value` + `onValueChange`) or uncontrolled
(`defaultValue`), with single or multiple selection.

```tsx title="src/screens/TypeFilter.tsx"
import { useState } from 'react';
import { View } from 'react-native';

import { MaterialChipGroup } from 'tempest-react-native-sdk/android';

const TYPES = [
  { value: 'water', label: 'Water' },
  { value: 'fire', label: 'Fire' },
  { value: 'grass', label: 'Grass', disabled: true },
];

export function TypeFilter() {
  const [types, setTypes] = useState<string[]>(['water']);
  const [sort, setSort] = useState('');

  return (
    <View style={{ gap: 16 }}>
      <MaterialChipGroup
        type="multiple"
        options={TYPES}
        value={types}
        onValueChange={(next) => setTypes(Array.isArray(next) ? next : [next])}
        accessibilityLabel="Types"
      />
      <MaterialChipGroup
        options={[
          { value: 'recent', label: 'Recent' },
          { value: 'popular', label: 'Popular' },
        ]}
        value={sort}
        onValueChange={(next) => setSort(typeof next === 'string' ? next : '')}
        accessibilityLabel="Sort by"
      />
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `MaterialChipOption[]` | — | `{ value: string; label: string; disabled?: boolean }`. |
| `type` | `'single' \| 'multiple'` | `'single'` | `single` keeps one value (`''` when cleared); `multiple` keeps a list. |
| `value` | `string \| string[]` | — | Controlled value: `string` for `single`, `string[]` for `multiple`. |
| `defaultValue` | `string \| string[]` | `''` / `[]` | Initial value in uncontrolled mode. |
| `onValueChange` | `(value: string \| string[]) => void` | — | Receives the next value. |
| `disabled` | `boolean` | `false` | Disables every chip. |
| `accessibilityLabel` | `string` | — | Accessible name of the group. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

Selection follows the web `ToggleGroup` rules: in `single`, tapping the selected chip clears
it (`''`); in `multiple`, the chip is added to or removed from the list. The group is
announced as a `radiogroup` (`single`) or `group` (`multiple`), and Compose exposes each
chip's state to TalkBack.

!!! tip "Narrow the value type"
    `value` and `onValueChange` use `string | string[]` in both modes. Keep the state in your
    mode's type and convert in the callback, as in the example.

!!! info "Web difference"
    Chips come from `options`, not `ToggleGroupItem` children, because Compose chips cannot
    host React Native children.

## `MaterialFloatingActionButton`

The Material 3 floating action button, with the same props as the web
`FloatingActionButton`. It is **round** with only `icon` and becomes an **extended pill**
when `label` is set.

```tsx title="src/screens/TasksScreen.tsx"
import { View } from 'react-native';

import { MaterialFloatingActionButton, showAndroidToast } from 'tempest-react-native-sdk/android';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function TasksScreen() {
  return (
    <View style={{ flex: 1 }}>
      <ThemedText>Task list</ThemedText>
      <MaterialFloatingActionButton
        icon="+"
        accessibilityLabel="New task"
        onPress={() => showAndroidToast('Create task')}
      />
    </View>
  );
}
```

Extended and inline:

```tsx title="src/components/ExtendedFab.tsx"
import { MaterialFloatingActionButton } from 'tempest-react-native-sdk/android';

export function ExtendedFab() {
  return (
    <MaterialFloatingActionButton
      position="none"
      size="lg"
      variant="surface"
      icon="✎"
      label="Compose"
      onPress={() => undefined}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | `ReactNode` | — | Icon. Required. |
| `label` | `ReactNode` | — | With it, the FAB becomes extended (icon + text). |
| `position` | `'bottom-right' \| 'bottom-left' \| 'none'` | `'bottom-right'` | Corner (absolute, relative to the parent) or `'none'` for inline. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | 40, 56 or 72 dp, as on the web. Material 3's large FAB is 96 dp: use `style`. |
| `variant` | `'primary' \| 'surface'` | `'primary'` | `primary` is the `primarySolid` fill with `primaryOnSolid`; `surface`, the surface fill with `text`. |
| `disabled` | `boolean` | `false` | Disables the button. |
| `onPress` | `PressableProps['onPress']` | — | Tap action. |
| `aria-label` / `accessibilityLabel` | `string` | the `label` text | TalkBack name (`aria-label` wins, as on the web). |
| `style` | `StyleProp<ViewStyle>` | — | Button style. |

It also accepts the other `PressableProps` (`onLongPress`, `testID`, ...). Ripple and
elevation follow Material 3.

!!! warning "An icon-only FAB needs a name"
    Without `label`, TalkBack has nothing to read: the icon is hidden from accessibility.
    Pass `aria-label` (or `accessibilityLabel`); with neither, the FAB warns in the console
    in development.

!!! tip "Icon colors"
    Only text icons (`string`/`number`) get the right color (`primaryOnSolid` in `primary`, `text`
    in `surface`). An element (an SVG, for example) is not recolored: give it a contrasting
    color.

!!! info "Web difference"
    React Native has no `position: fixed`. `position` places the FAB `absolute` inside its
    parent, so render it as a direct child of the screen container. `onClick` becomes
    `onPress`, `aria-label` becomes `accessibilityLabel` and `className` becomes `style`.

## Snackbar and toast

### `MaterialSnackbarProvider` and `useMaterialSnackbar`

The Material 3 `SnackbarHost` (Compose through `@expo/ui`): short messages at the bottom,
with an optional action and a queue. It is the native sibling of the web
`ToastProvider`/`useToast`.

Wrap the app (or the part of it that shows snackbars):

```tsx title="src/app/_layout.android.tsx"
import { Stack } from 'expo-router';

import { MaterialSnackbarProvider } from 'tempest-react-native-sdk/android';

export default function AndroidRootLayout() {
  return (
    <MaterialSnackbarProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </MaterialSnackbarProvider>
  );
}
```

And show from any component below:

```tsx title="src/components/DeleteItemButton.tsx"
import { useMaterialSnackbar } from 'tempest-react-native-sdk/android';
import { Button } from 'tempest-react-native-sdk/ui';

export function DeleteItemButton({ onUndo }: { onUndo: () => void }) {
  const { show } = useMaterialSnackbar();

  async function remove() {
    const result = await show({ message: 'Item removed', actionLabel: 'Undo', duration: 'long' });
    if (result === 'actionPerformed') {
      onUndo();
    }
  }

  return <Button label="Remove" onPress={() => void remove()} />;
}
```

`show(options): Promise<MaterialSnackbarResult>` resolves with `'actionPerformed'` when the
action is tapped and `'dismissed'` on timeout or close. Calls made while a snackbar is on
screen **wait their turn**, as in Compose's `SnackbarHostState`.

| `show` option | Type | Default | Description |
| --- | --- | --- | --- |
| `message` | `string` | — | Text. |
| `actionLabel` | `string` | — | Action button label. Without it, there is no action. |
| `withDismissAction` | `boolean` | `false` | Shows a close icon. |
| `duration` | `'short' \| 'long' \| 'indefinite'` | `'short'` without action, `'indefinite'` with one | Time on screen, as in Compose. |

| Provider prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | The app. |
| `containerColor` | `ColorValue` | Material 3 `inverseSurface` | Background color. |
| `contentColor` | `ColorValue` | `inverseOnSurface` | Message color. |
| `actionContentColor` | `ColorValue` | `inversePrimary` | Action label color. |
| `dismissActionContentColor` | `ColorValue` | — | Close icon color. |
| `actionOnNewLine` | `boolean` | `false` | Puts the action below the message, for long labels. |
| `style` | `StyleProp<ViewStyle>` | — | Style of the full-size root view. |

The snackbar sits `Math.max(bottomInset, theme.spacing.lg)` above the bottom edge, so the
edge-to-edge navigation bar never covers it. It is announced as a live region
(`accessibilityLiveRegion="polite"`).

!!! warning "Use it inside the provider"
    On Android, `useMaterialSnackbar` outside a `MaterialSnackbarProvider` throws
    `useMaterialSnackbar must be used inside a MaterialSnackbarProvider.`

!!! info "Off Android"
    Unlike the other components, the provider **never drops its children**, since it wraps
    the app. In production, off Android, it renders only `children`, and `show` resolves
    `'dismissed'` without showing anything. In `__DEV__` both still throw. For the same code
    on every platform, use [`useToast` from `/ui`](../components/overlay.md#toastprovider-and-usetoast).

!!! info "Web difference"
    The API follows Compose (`message`, `actionLabel`, `duration`, `withDismissAction`, a
    promise of the result), not the web toast variants (`success`, `error`, ...).

### `showAndroidToast`

The system `ToastAndroid`: plain text, no action, drawn by the OS above every window. It
survives navigation and the app going to the background, and needs no provider.

```tsx title="src/components/CopyButton.tsx"
import { showAndroidToast } from 'tempest-react-native-sdk/android';
import { Button } from 'tempest-react-native-sdk/ui';

export function CopyButton() {
  return <Button label="Copy code" onPress={() => showAndroidToast('Code copied', 'long')} />;
}
```

`showAndroidToast(message: string, duration?: 'short' | 'long'): void`. `short` (default)
lasts about 2 s; `long`, about 3.5 s. For a message with an action, use the snackbar.

## Back button

### `useAndroidBackHandler`

Subscribes to the Android back button (or gesture) while the component is mounted.

```tsx title="src/screens/EditorScreen.android.tsx"
import { useState } from 'react';
import { View } from 'react-native';

import { useAndroidBackHandler } from 'tempest-react-native-sdk/android';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

export function EditorScreen() {
  const [dirty, setDirty] = useState(true);
  const [askDiscard, setAskDiscard] = useState(false);

  useAndroidBackHandler(
    () => {
      if (dirty) {
        setAskDiscard(true);
        return true;
      }
      return false;
    },
    { enabled: dirty }
  );

  return (
    <View>
      <ThemedText>{askDiscard ? 'Discard changes?' : 'Editing'}</ThemedText>
      <Button label="Discard" onPress={() => setDirty(false)} />
    </View>
  );
}
```

`useAndroidBackHandler(handler: () => boolean | void, options?)`:

- return `true` from `handler` to **consume** the press (close a sheet, ask for
  confirmation);
- return `false` or nothing to let the next handler or the navigator handle it;
- the latest `handler` is always used without re-subscribing, so an inline arrow function is
  fine;
- handlers registered later run first, as in `BackHandler`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Whether the handler is registered. |

### `useAndroidDoubleBackToExit`

A preset on top of the hook above: the first back press shows a `ToastAndroid` and is
consumed; a second press within `timeoutMs` exits the app (`BackHandler.exitApp()`).

```tsx title="src/screens/HomeScreen.android.tsx"
import { useAndroidDoubleBackToExit } from 'tempest-react-native-sdk/android';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function HomeScreen() {
  useAndroidDoubleBackToExit({ message: 'Press back again to exit', timeoutMs: 2500 });

  return <ThemedText>Home</ThemedText>;
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `message` | `string` | "Toque em voltar de novo para sair" (`tempest.androidBack.exitHint`) | Toast on the first press. Wins over the catalog. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Language of the default toast. English for `en`/`en-*`, pt-BR otherwise. |
| `timeoutMs` | `number` | `2000` | Window, in ms, for the second press. |
| `enabled` | `boolean` | `true` | Whether the preset is active. |

!!! warning "Root screen only"
    Enabled on an inner screen, the preset swallows normal back navigation. Use `enabled` to
    turn it on only while the screen is the root of the stack.

!!! tip "Translate the message"
    The default is Portuguese. In an app with i18n, pass `message` with the translated text.

## Recap

- `/android` brings Material You (`useMaterialYouThemeOverrides`, `useMaterialYouColors`,
  `materialColorsToThemeOverrides`), Compose controls (`MaterialDatePicker`,
  `MaterialChipGroup`), `MaterialFloatingActionButton`, snackbar and toast, and the
  back-button hooks.
- Install `@expo/ui`.
- Off Android: error in dev, `null`/inert value in production. Hooks go in `.android.tsx`
  files; see the [Platform contract](../advanced/platform-contract.md).
- The controls keep the web API (string values, `onChange`/`onValueChange` with the value),
  with Android extras such as `is24Hour` and `placeholder`.
- The iOS counterpart is in [iOS (`/ios`)](ios.md).
