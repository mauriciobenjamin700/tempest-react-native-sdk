# Theme and tokens

This is the reference for the package's **root entry**: design tokens, the light/dark
theme, the theme generator driven by your brand color, color utilities, the providers and
the persisted preferences. Everything comes from:

```tsx
import { createTheme, Spacing, useStyles, useThemeMode } from 'tempest-react-native-sdk';
```

The root needs no peer beyond the required ones. Two **optional** peers improve
`AppProviders` on Android (the navigation bar and window background follow the theme):

```bash
npx expo install expo-navigation-bar expo-system-ui
```

!!! tip "Tutorial first"
    The walkthrough — brand color in `AppProviders`, `useStyles`, a mode toggle, a settings
    tab and your own storage key — is in [Theme](../tutorial/theme.md) and
    [Preferences and storage](../tutorial/preferences.md). This page doesn't repeat it: it
    lists **every symbol**, its values and its contract.

## Map of the root entry

| Group | Symbols |
| --- | --- |
| Theme | `AppTheme`, `lightTheme`, `darkTheme`, `themes`, `createTheme`, `ThemeOverrides`, `CreateThemeOptions`, `GeneratedTheme` |
| Presets | `themePresets`, `getThemePreset`, `ThemePresetName`, `RADIUS_PRESETS`, `themeContrast` |
| Tokens | `Palette`, `Spacing`, `Radius`, `TypographyScale`, `Fonts`, `Shadows` |
| Scales | `SpaceScale`, `ZIndex`, `Breakpoints`, `FocusRing`, `Motion` |
| Color | `createColorScale`, `contrastRatio`, `readableForeground`, `relativeLuminance`, `hexToRgb`, `rgbToHex`, `hexToOklch`, `oklchToHex`, `hexToRgbaString` |
| Hooks | `useTheme`, `useThemeMode`, `useStyles`, `useColorScheme`, `ThemeModeContext` |
| Providers | `AppProviders`, `TempestProvider`, `ThemeScope`, `createNavigationTheme` |
| Preferences | `UserPreferencesProvider`, `useUserPreferences`, `UserPreferencesContext`, `DEFAULT_USER_PROFILE` |
| Storage | `createExpoStorage`, `createMemoryStorage`, `createStorageKey`, `STORAGE_KEYS`, `StorageAdapter`, `StorageKey` |

!!! info "Difference from web"
    The web ships tokens as CSS variables (`--tempest-*`) and stylesheets. React Native has
    no CSS: here the same tokens are **TypeScript objects** you spread into a `StyleSheet`,
    and the resolved theme arrives through context (`useTheme`). There is no
    `data-tempest-theme`, `color-scheme`, anti-flash script or `utilities.css`.

## `AppTheme`: the resolved theme

`useTheme()` returns an `AppTheme` — one object per scheme (light or dark):

| Field | Type | Contents |
| --- | --- | --- |
| `mode` | `ThemeMode` (`'light' \| 'dark'`) | This theme's scheme. |
| `colors` | `ThemeColors` | Every color token (native + web names). |
| `spacing` | `ThemeSpacing` | The `Spacing` scale (or its override). |
| `radius` | `ThemeRadius` | The `Radius` scale (or its override). |
| `typography` | `typeof TypographyScale` | Ready-made text styles. |
| `fonts` | `typeof Fonts` | Per-platform families. |
| `shadows` | `typeof Shadows` | Ready-made elevations. |
| `chart` | `readonly string[]` | Color cycle for chart series. |

`lightTheme` and `darkTheme` are the base themes, and `themes` is `{ light, dark }`. Three
types describe the mode:

| Type | Values | Use |
| --- | --- | --- |
| `ThemeMode` | `'light' \| 'dark'` | The applied scheme. |
| `ResolvedTheme` | `'light' \| 'dark'` | Same as `ThemeMode`; the web name. |
| `ThemePreference` | `'light' \| 'dark' \| 'system'` | The user's choice. |

!!! info "Difference from web"
    On web `ThemeMode` includes `'system'`. Here the union with `'system'` is
    `ThemePreference`, and `ThemeMode` is the already-resolved scheme.

## `theme.colors`

### Native tokens

These are the keys of `Palette.light` / `Palette.dark`:

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `background` | `#F6F7FB` | `#0E1117` | Screen background. |
| `surface` | `#FFFFFF` | `#161B22` | Card, sheet. |
| `surfaceSubtle` | `#EEF1F6` | `#1E242E` | Recessed surface, track. |
| `border` | `#E5E8F0` | `#2A313D` | Borders and dividers. |
| `text` | `#14171F` | `#F0F3F8` | Main text. |
| `textSecondary` | `#5D6679` | `#9BA4B5` | Secondary text. |
| `textMuted` | `#8A94A6` | `#6E7787` | Placeholder, caption. |
| `accent` | `#4F6EF7` | `#6E89FF` | Brand color. |
| `accentTint` | `#EEF2FF` | `#1D2540` | Soft brand background. |
| `accentText` | `#FFFFFF` | `#FFFFFF` | Light brand ink. Text on a filled control uses `primaryOnSolid` over `primarySolid` (see below). |
| `success` / `successTint` | `#15803D` / `#ECFDF3` | `#4ADE80` / `#132A1E` | Success. |
| `warning` / `warningTint` | `#B45309` / `#FEF7EC` | `#FBBF24` / `#2B2112` | Warning. |
| `danger` / `dangerTint` | `#DC2626` / `#FEF2F2` | `#F87171` / `#2D1719` | Error, destructive. |

### Web names (`TempestColorTokens`)

The `tempest-react-sdk` `--tempest-*` tokens, camel-cased, are also on `theme.colors`. Some
are **aliases** of a native token and always hold the same value:

| Web alias | Native token |
| --- | --- |
| `bg` | `background` |
| `surface2` | `surfaceSubtle` |
| `textSubtle` | `textMuted` |
| `primary` | `accent` |
| `primarySoft` | `accentTint` |
| `primaryForeground`, `textOnPrimary` | `accentText` |
| `successBg` / `warningBg` / `dangerBg` | `successTint` / `warningTint` / `dangerTint` |
| `infoBg` | `infoTint` |
| `chartGrid` | `border` (one-way) |
| `chartAxis` | `textMuted` (one-way) |

The rest are derived:

| Family | Tokens |
| --- | --- |
| Neutrals | `surface3`, `borderStrong`, `neutralSolid`, `neutralOnSolid` |
| Brand | `primaryHover`, `primaryActive`, `primarySoftHover`, `primaryOnSoft`, `primarySolid`, `primaryOnSolid`, `focusRingColor`, `selectedIndicator` |
| Status (`success`, `warning`, `danger`, `info`) | `<status>Fg`, `<status>Bg`, `<status>Border`, `<status>Solid`, `<status>OnSolid`, plus `info`, `infoTint` and `dangerHover` |
| Charts | `chart1` … `chart8`, `chartGrid`, `chartAxis` |

`ThemeColor` is the union of all these keys (`keyof ThemeColors`) — handy for a prop that
takes a token name.

### Solid fill with text on top

When a component paints text or an icon **on** a filled color, it uses a solid/on-solid
pair, never `accent` + `accentText` or `danger` + white:

| Pair | Where | Light | Dark |
| --- | --- | --- | --- |
| `primarySolid` / `primaryOnSolid` | `Button` `primary`, `FloatingActionButton`, solid `primary` `Badge`, current `Pagination` page, selected calendar day, checked `Checkbox`, `AppBar` `primary` | `#3951d5` / white (6.34:1) | `#6e89ff` / `#1f0606` (6.15:1) |
| `dangerSolid` / `dangerOnSolid` | `Button` `danger`, solid `danger` `Badge` and `Alert`, `BottomNavigation` and `NavigationRail` badges, `AudioRecorder` stop button, `Timeline` `danger` marker, `LiveRouteMap` destination | `#b31418` / white (6.93:1) | `#f87171` / `#1f0606` (6.98:1) |
| `<status>Solid` / `<status>OnSolid` | solid `Badge` and `Alert`, `Timeline` markers, `LiveRouteMap` stop (`info`), `Toast` stripe | `success` `#09682f` / white (6.92:1) | `success` `#4ade80` / `#1f0606` (11.09:1) |
| `neutralSolid` / `neutralOnSolid` | solid `neutral` `Badge` and `Alert`, `LiveRouteMap` count badge | `#344054` / white (10.46:1) | `#344054` / white (10.46:1) |

`primarySolid` comes from the brand ramp: it starts at step 600 (light) or 500 (dark), like
`<status>Solid`, and walks the ramp until the readable ink clears 4.5:1 (WCAG AA). The ink
(`primaryOnSolid`) is white or the near-black `#1f0606` (`ON_SOLID_INK`), whichever
measures higher. `createTheme(mode, { primary })` and `themePresets` derive the pair the
same way, so a light brand (yellow, cyan) gets dark ink on its own.

`accent`, `accentText` and `danger` **did not change**: they are still the brand and error
colors for standalone text, borders and icons.

!!! info "Difference from the web"
    The web paints the primary button on `--tempest-primary` and flips
    `--tempest-primary-foreground` to dark ink in the dark theme. The native default
    `accent` (`#4F6EF7`) only reaches 4.28:1 with white in light, so the solid pair is a
    separate token (`primarySolid` / `primaryOnSolid`). `dangerSolid` / `dangerOnSolid`
    share the name and role of `--tempest-danger-solid` / `--tempest-danger-on-solid`.

!!! warning "Native `accent` override"
    `createTheme(mode, { colors: { accent } })` does not recompute `primarySolid` /
    `primaryOnSolid` (just as it does not recompute `primaryHover`). For a new brand, pass
    `{ primary }`, which derives the whole family, or override the pair alongside.

`neutralSolid` is the web `--tempest-gray-700`: the web gray ramp does not flip in dark,
so the default value is the same in both schemes. `createTheme(mode, { gray })` moves the
pair to step 700 of the new ramp, with the ink measured.

### Text on tints and outlines

Text in a tone's color over its own tint (or over the page, for `outline`) is measured at
4.5:1 too. The base color does not always get there (`accent` on `accentTint` is 3.83:1 in
light, `danger` on `dangerTint` 4.41:1), so `Badge`, `Tag`, `Alert` and `Banner` paint the
text with the tone's readable ink, as the web does:

| Tone | Text (`soft` and `outline`) | Light | Dark |
| --- | --- | --- | --- |
| `primary` | `primaryOnSoft` on `accentTint` | `#3951d5` (5.67:1) | `#a9bcfb` (8.11:1) |
| `success` / `warning` / `danger` / `info` | `<status>Fg` on `<status>Tint` | `danger` `#680508` (11.90:1) | `danger` `#feada9` (9.43:1) |
| `neutral` | `textSecondary` on `surfaceSubtle` | 5.09:1 | 6.21:1 |

The `outline` border keeps the tone's base color (`accent`, `danger`…). The `info` tone
uses the `info*` family (it used `accent` before).

!!! warning "`textMuted` is not `--tempest-text-muted`"
    The native `textMuted` predates the alignment with the web and matches
    `--tempest-text-subtle`. The web `--tempest-text-muted` role is the native
    `textSecondary`.

## `createTheme`

Two signatures:

```tsx
import { createTheme, themePresets, type AppTheme } from 'tempest-react-native-sdk';

const dark: AppTheme = createTheme('dark', { primary: '#7c3aed', radius: 'lg' });
const light: AppTheme = createTheme('light', { colors: { accent: '#0f766e' }, spacing: { lg: 20 } });
const both = createTheme({ ...themePresets.emerald, radius: 'full' });
```

- `createTheme(mode, overrides?)` returns **one** `AppTheme`. Without `overrides`, it returns
  the shared base object (`themes[mode]`).
- `createTheme(options?)` is the web shape: it returns a `GeneratedTheme` (`{ light, dark }`).

`overrides` takes two shapes, together or apart. Web options are applied first and native
tokens win.

### Web shape: `CreateThemeOptions`

| Option | Type | What it generates |
| --- | --- | --- |
| `primary` | `string` (hex) | The whole brand family (`primary*`, `primarySolid` / `primaryOnSolid`, `focusRingColor`, `selectedIndicator`) with contrast measured against the surfaces. |
| `gray` | `string` (hex) | The neutral ramp: background, surfaces, borders and text. |
| `success` / `warning` / `danger` / `info` | `string` (hex) | The status family (`Fg`, `Bg`, `Border`, `Solid`, `OnSolid`). |
| `chart` | `string[]` | `theme.chart` and `chart1`…`chart8` (cycled when shorter than 8). |
| `radius` | `ThemeRadiusPreset \| Partial<Record<ThemeRadiusStep, string \| number>>` | A preset or single steps (`8`, `"8px"`, `"0.5rem"` at 16 dp per rem). |
| `focusRingAlpha` | `number` | Translucent focus ring (warns in dev when `< 1`). |

!!! info "Difference from web"
    `selector`, `darkSelector`, `inverse` and `inverseSelector` don't exist: they are CSS
    concepts. And instead of CSS variable maps, the result is one `AppTheme` per scheme.

### Native shape: `ThemeOverrides`

| Field | Type | Effect |
| --- | --- | --- |
| `colors` | `Partial<ThemeColors>` | Overrides exact tokens. |
| `spacing` | `Partial<ThemeSpacing>` | Overrides `Spacing` steps. |
| `radius` | `Partial<ThemeRadius>` | Overrides `Radius` steps. |

Color merge rules:

- Aliases stay in sync both ways (`primary` ↔ `accent`, `bg` ↔ `background`…) unless you
  override both sides.
- `chartGrid` and `chartAxis` are one-way: they follow `border` and `textMuted`, but
  changing a chart color never changes borders or text.
- Overriding a token does **not** regenerate derived states (`primaryHover` keeps its old
  value). For a full ramp, use the web `primary` option.

### `RADIUS_PRESETS`

`radius: 'lg'` applies these steps (dp); `full` turns `md` and up into pills:

| Preset | `xs` | `sm` | `md` | `lg` | `xl` | `2xl` |
| --- | --- | --- | --- | --- | --- | --- |
| `none` | 0 | 0 | 0 | 0 | 0 | 0 |
| `sm` | 1 | 2 | 4 | 6 | 8 | 12 |
| `md` | 2 | 4 | 8 | 12 | 16 | 24 |
| `lg` | 4 | 6 | 12 | 16 | 22 | 32 |
| `xl` | 6 | 10 | 16 | 24 | 32 | 44 |
| `full` | 4 | 8 | 9999 | 9999 | 9999 | 9999 |

### Ready-made presets

`themePresets` holds six brand descriptions (`tempest`, `violet`, `emerald`, `rose`,
`slate`, `amber`), each a plain `CreateThemeOptions` — spread one and tweak a field:

```tsx
import { Stack } from 'expo-router';

import { AppProviders, themePresets, type ThemePresetName } from 'tempest-react-native-sdk';

const BRAND: ThemePresetName = 'violet';
const THEME = {
  defaultTheme: 'system' as const,
  themeOverrides: { light: themePresets[BRAND], dark: themePresets[BRAND] },
};

export function RootLayout() {
  return (
    <AppProviders theme={THEME}>
      <Stack screenOptions={{ headerShown: false }} />
    </AppProviders>
  );
}
```

`getThemePreset(name)` looks up any `string` (from storage or a deep link) and returns
`undefined` for an unknown name instead of crashing boot.

!!! note "`tempest` is not the native default"
    The `tempest` preset restates the **web** brand (`#0066ff`), which differs from the
    built-in native palette (`#4F6EF7`). Use it to match a web app, not to "reset to default".

### Auditing your brand's contrast

`themeContrast({ primary })` returns the contrast ratio between the generated foreground
and the brand color (or `null` without `primary`). Good for a test that asserts AA:

```tsx
import { themeContrast } from 'tempest-react-native-sdk';

const ratio = themeContrast({ primary: '#facc15' });
const passesAA = ratio !== null && ratio >= 4.5;
```

`THEME_STATUSES` is `['success', 'warning', 'danger', 'info']`, in generation order.

## Static tokens

The tokens are also exported as constants, for use **outside React** (a splash, a
module-level style, a test). Inside components prefer `theme.*`, which honors overrides.

```tsx
import { StyleSheet } from 'react-native';

import { Fonts, Palette, Radius, Shadows, Spacing, TypographyScale } from 'tempest-react-native-sdk';

export const staticStyles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: Palette.light.accent,
    padding: Spacing.xl,
    borderRadius: Radius.lg,
    ...Shadows.md,
  },
  title: { ...TypographyScale.title, fontFamily: Fonts?.rounded, color: Palette.light.accentText },
});
```

### `Spacing` and `Radius` (dp)

| Token | `xs` | `sm` | `md` | `lg` | `xl` | `xxl` | `xxxl` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Spacing` | 4 | 8 | 12 | 16 | 24 | 32 | 48 |

| Token | `xs` | `sm` | `md` | `lg` | `xl` | `2xl` | `full` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Radius` | 4 | 8 | 12 | 16 | 20 | 28 | 9999 |

### `TypographyScale`

| Style | `fontSize` | `lineHeight` | `fontWeight` |
| --- | --- | --- | --- |
| `caption` | 12 | 16 | `500` |
| `small` | 14 | 20 | `400` |
| `smallBold` | 14 | 20 | `600` |
| `default` | 16 | 24 | `400` |
| `heading` | 18 | 26 | `600` |
| `subtitle` | 24 | 32 | `600` |
| `title` | 32 | 40 | `700` |

### `Fonts`

A `Platform.select` with four families (`sans`, `serif`, `rounded`, `mono`): system fonts on
iOS (`system-ui`, `ui-serif`, `ui-rounded`, `ui-monospace`), `normal` / `serif` /
`monospace` on Android and CSS variables on web.

!!! warning "`Fonts` may be `undefined` in the type"
    Since it comes from `Platform.select`, its type includes `undefined`: access it as
    `Fonts?.sans`.

### `Shadows`

`none`, `xs`, `sm`, `md`, `lg`, `xl`. Each carries `shadowColor`, `shadowOffset`,
`shadowOpacity`, `shadowRadius` (iOS/web) **and** `elevation` (Android) — spread it into a
style and both platforms get a shadow. The web inset `--tempest-shadow-inner` has no native
equivalent.

## Scales

Ported from the web CSS variables, in dp:

| Constant | Values |
| --- | --- |
| `SpaceScale` | `0`: 0 · `1`: 4 · `2`: 8 · `3`: 12 · `4`: 16 · `5`: 20 · `6`: 24 · `7`: 28 · `8`: 32 · `10`: 40 · `12`: 48 · `16`: 64 · `20`: 80 · `24`: 96 |
| `ZIndex` | `base` 0 · `raised` 10 · `dropdown` 1000 · `sticky` 1020 · `overlay` 1050 · `modal` 1100 · `popover` 1150 · `toast` 1200 · `tooltip` 1300 |
| `Breakpoints` | `xs` 480 · `sm` 640 · `md` 768 · `lg` 1024 · `xl` 1280 · `2xl` 1536 |
| `FocusRing` | `width` 3 · `offset` 2 (the color is `theme.colors.focusRingColor`) |
| `Motion.duration` | `instant` 0 · `fast` 120 · `base` 180 · `slow` 280 · `slower` 420 (ms) |
| `Motion.easing` | `linear`, `in`, `out`, `inOut`, `emphasized`, `bounce` — `cubic-bezier` control points |

React Native has no media queries: compare `Breakpoints` with the window width.

```tsx
import type { ReactNode } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import { Breakpoints, SpaceScale } from 'tempest-react-native-sdk';

export function ResponsiveGrid({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const columns = width >= Breakpoints.lg ? 3 : width >= Breakpoints.sm ? 2 : 1;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SpaceScale[4] }}>
      <Text>{columns}</Text>
      {children}
    </View>
  );
}
```

`Motion.easing` is built for `Easing.bezier(...curve)`, from either React Native or
Reanimated:

```tsx
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing } from 'react-native';

import { Motion } from 'tempest-react-native-sdk';

export function FadeIn({ children }: { children: ReactNode }) {
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: Motion.duration.base,
      easing: Easing.bezier(...Motion.easing.out),
      useNativeDriver: true,
    }).start();
  }, [opacity]);
  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}
```

!!! tip "Reduced motion"
    `Motion` doesn't bake in the reduced-motion preference. Pair the durations with
    `usePrefersReducedMotion` from `tempest-react-native-sdk/hooks`.

!!! warning "`ZIndex` on Android"
    Android also orders siblings by `elevation`. A raised layer may need a matching
    `elevation` besides `zIndex`.

## Color utilities

The same math `createTheme` uses, standalone. All take hex.

| Function | Returns | What it does |
| --- | --- | --- |
| `createColorScale(hex, mode, options?)` | `Record<ScaleStep, string>` | A 10-step ramp (`50`…`900`) in OKLCH. In `'dark'` the ramp is inverted. `options`: `anchor` (default `true`, pins `500` to the given color) and `neutral` (default `false`, neutral curve). |
| `contrastRatio(a, b)` | `number` | WCAG 2.x contrast, 1 to 21. |
| `relativeLuminance(hex)` | `number` | WCAG relative luminance, 0 to 1. |
| `readableForeground(bg, light?, dark?)` | `string` | The candidate with the higher contrast over `bg` (defaults `#ffffff` and `#101828`). |
| `hexToRgb(hex)` | `{ r, g, b }` | sRGB channels from 0 to 1. Accepts `#abc`, `#abcd`, `#aabbcc`, `#aabbccdd` (alpha ignored). **Throws `Error`** on invalid hex. |
| `rgbToHex(r, g, b)` | `string` | 0–1 channels (clamped) to `#rrggbb`. |
| `hexToOklch(hex)` / `oklchToHex(oklch)` | `Oklch` / `string` | OKLCH conversion; the way back reduces chroma until it fits sRGB. |
| `hexToRgbaString(hex, alpha)` | `string` | `rgb(r g b / alpha)`, accepted by RN's color parser on Android, iOS and web. |

```tsx
import { Text, View } from 'react-native';

import { contrastRatio, Radius, readableForeground } from 'tempest-react-native-sdk';

export function BrandBadge({ background }: { background: string }) {
  const color = readableForeground(background);
  const passes = contrastRatio(background, color) >= 4.5;
  return (
    <View style={{ backgroundColor: background, padding: 8, borderRadius: Radius.full }}>
      <Text style={{ color }}>{passes ? 'AA' : 'Low contrast'}</Text>
    </View>
  );
}
```

!!! warning "Hex coming from the user"
    The color functions throw `Error('Invalid hex color: ...')` on non-hex input. Validate
    (or `try/catch`) when the color comes from a form or the API.

## Hooks and context

| Hook | Returns | Outside the provider |
| --- | --- | --- |
| `useTheme()` | `AppTheme` | `lightTheme` |
| `useThemeMode()` | `ThemeContextValue` | Light theme, `'system'` preference, no-op setters |
| `useStyles(factory)` | `factory(theme)`'s result, cached per theme and per factory | Uses `lightTheme` |
| `useColorScheme()` | `'light' \| 'dark' \| null` | The system scheme (React Native's) |

`ThemeContextValue`:

| Field | Type | Description |
| --- | --- | --- |
| `mode` | `ThemeMode` | The applied scheme. |
| `preference` | `ThemePreference` | The user's choice. |
| `theme` | `AppTheme` | The applied theme. |
| `setMode(mode)` | `(ThemeMode) => void` | Pins light or dark (persisted). |
| `setPreference(pref)` | `(ThemePreference) => void` | Pins a scheme or goes back to following the system (persisted). |
| `toggleMode()` / `toggleTheme()` | `() => void` | Switches light ↔ dark (the second is the web name). |

The setters write to storage in the background; a failed write only logs a
`console.warn`. To handle the error, use `setThemePreference` from `useUserPreferences`,
which returns the `Promise`.

A three-way picker, with `useStyles`:

```tsx
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useStyles, useThemeMode, type AppTheme } from 'tempest-react-native-sdk';

export function ThemePicker() {
  const { preference, setPreference } = useThemeMode();
  const styles = useStyles(createPickerStyles);
  return (
    <View style={styles.row}>
      {(['light', 'dark', 'system'] as const).map((option) => (
        <Pressable
          key={option}
          accessibilityRole="radio"
          accessibilityState={{ selected: preference === option }}
          onPress={() => setPreference(option)}
          style={[styles.option, preference === option && styles.selected]}>
          <Text style={styles.label}>{option}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const createPickerStyles = (theme: AppTheme) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: theme.spacing.sm },
    option: {
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.radius.full,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    selected: { backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.primary },
    label: { ...theme.typography.smallBold, color: theme.colors.text },
  });
```

### An always-dark section with `ThemeScope`

`ThemeScope` forces a scheme on a subtree — a dark banner inside a light app, for
example. It builds that scheme with the same `themeOverrides` the app passed to
`TempestProvider`, so the brand survives:

```tsx
import { ThemeScope } from 'tempest-react-native-sdk';
import { Button, ThemedText, ThemedView } from 'tempest-react-native-sdk/ui';

export function PromoBanner() {
  return (
    <ThemeScope mode="dark">
      <ThemedView style={{ padding: 16, gap: 8 }}>
        <ThemedText type="subtitle">Annual plan</ThemedText>
        <Button label="Subscribe" />
      </ThemedView>
    </ThemeScope>
  );
}
```

| Prop | Type | Description |
| --- | --- | --- |
| `mode` | `ThemeMode` | The scheme forced on the subtree. |
| `children` | `ReactNode` | The section. |

Inside the scope, `useTheme()` and `useThemeMode().mode` answer with the forced scheme;
`preference` and the setters (`setMode`, `toggleMode`…) still drive the app's preference,
which the scope ignores. Without a `TempestProvider`, it uses the base theme of that
scheme. `ThemeScope` paints nothing: the background comes from what you put inside it
(`ThemedView`, `Card`).

## Providers

`AppProviders` is the recommended mount point (see the [tutorial](../tutorial/theme.md)).
Its theme layer is `TempestProvider`, which you can mount directly:

| `TempestProvider` prop | Type | Default | Description |
| --- | --- | --- | --- |
| `storage` | `StorageAdapter` | `createExpoStorage()` | Where preferences are saved. Read on mount only. |
| `camera` | `CameraAdapter` | `expo-image-picker` adapter | Photo source for `useCamera`. |
| `initialThemePreference` | `ThemePreference` | `'system'` | Preference while nothing is stored. |
| `themeOverrides` | `{ light?, dark? }` | — | `ThemeOverrides \| CreateThemeOptions` per scheme. |
| `defaultProfile` | `UserProfile` | `DEFAULT_USER_PROFILE` | Profile before any `updateProfile`. |
| `safeAreaInitialMetrics` | `Metrics \| null` | — | Initial metrics for `SafeAreaProvider`. Tests only. |

`TempestProvider` mounts `GestureHandlerRootView`, `SafeAreaProvider`, the camera adapter,
`UserPreferencesProvider` and the theme, and paints the background with
`theme.colors.background`.

```tsx
import type { ReactNode } from 'react';

import { createMemoryStorage, STORAGE_KEYS, TempestProvider } from 'tempest-react-native-sdk';

const seeded = createMemoryStorage({
  [STORAGE_KEYS.themePreference]: JSON.stringify('dark'),
  [STORAGE_KEYS.hasCompletedOnboarding]: JSON.stringify(true),
});

export function TestHarness({ children }: { children: ReactNode }) {
  return (
    <TempestProvider
      storage={seeded}
      initialThemePreference="light"
      defaultProfile={{ displayName: 'Ana' }}
      safeAreaInitialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}>
      {children}
    </TempestProvider>
  );
}
```

!!! tip "Stable objects"
    The theme is rebuilt when `themeOverrides.light` or `.dark` changes identity. Declare
    the overrides at module level.

`createNavigationTheme(appTheme)` turns an `AppTheme` into the React Navigation / Expo
Router theme shape (`NavigationTheme`). `AppProviders` already does it; call it yourself
only when you mount `TempestProvider` without it.

## User preferences

`TempestProvider` includes `UserPreferencesProvider`. The fields of `useUserPreferences()`
are in the [preferences tutorial](../tutorial/preferences.md#what-is-already-saved) table;
here is the contract:

| `UserPreferencesProvider` prop | Type | Default |
| --- | --- | --- |
| `storage` | `StorageAdapter` | `createExpoStorage()` |
| `initialThemePreference` | `ThemePreference` | `'system'` |
| `defaultProfile` | `UserProfile` | `DEFAULT_USER_PROFILE` (`{ displayName: 'Tempest User' }`) |

- `storage` is captured **once**, on mount. To switch, remount the provider (e.g. with a
  `key`).
- Setters update state right away (optimistic). When the write fails, the field rolls back
  and the `Promise` **rejects** with the storage error — handle it with `try/catch`.
  Exception: `completeOnboarding` is not rolled back for the session, so the user is never
  trapped on the onboarding route.
- A stored value with an invalid shape is ignored and the default applies.
- `useUserPreferences()` **throws** `Error` outside a `UserPreferencesProvider`. To read
  without requiring the provider, use `useContext(UserPreferencesContext)`, which returns
  `null`.

```tsx
import { useState } from 'react';
import { Pressable, Text } from 'react-native';

import { useUserPreferences } from 'tempest-react-native-sdk';

export function ProfileName() {
  const { userProfile, updateProfile } = useUserPreferences();
  const [error, setError] = useState<string | null>(null);
  const rename = async (displayName: string) => {
    try {
      await updateProfile({ displayName });
      setError(null);
    } catch {
      setError('Could not save. Try again.');
    }
  };
  return (
    <Pressable onPress={() => void rename('Ana Souza')}>
      <Text>{userProfile.displayName}</Text>
      {error ? <Text>{error}</Text> : null}
    </Pressable>
  );
}
```

## Storage

| Symbol | What it is |
| --- | --- |
| `StorageAdapter` | `{ getItem, setItem, removeItem, clear? }`, all async. |
| `createExpoStorage()` | `AsyncStorage` adapter. Without the native module it warns in the console and falls back to memory (no persistence) instead of crashing. |
| `createMemoryStorage(initialEntries?)` | A `Map`-backed adapter, optionally pre-seeded. For tests and web without persistence. |
| `createStorageKey<T>(key, fallback, adapter)` | A typed `StorageKey<T>`: `get()` (JSON; returns `fallback` when empty or invalid), `set(value)`, `remove()` and `key`. |
| `STORAGE_KEYS` | The keys the SDK uses. |

| `STORAGE_KEYS` | Key | Stored value |
| --- | --- | --- |
| `themePreference` | `@tempest/theme-preference` | `"light"`, `"dark"` or `"system"` (JSON) |
| `hasCompletedOnboarding` | `@tempest/has-completed-onboarding` | `true` / `false` (JSON) |
| `userProfile` | `@tempest/user-profile` | `UserProfile` (JSON) |

Any object with the three methods is an adapter. One that prefixes keys (useful to keep
accounts apart on the same device):

```tsx
import type { StorageAdapter } from 'tempest-react-native-sdk';

export function createPrefixedStorage(prefix: string, inner: StorageAdapter): StorageAdapter {
  return {
    getItem: (key) => inner.getItem(`${prefix}${key}`),
    setItem: (key, value) => inner.setItem(`${prefix}${key}`, value),
    removeItem: (key) => inner.removeItem(`${prefix}${key}`),
  };
}
```

!!! warning "`get()` swallows errors"
    `StorageKey.get()` returns `fallback` for "nothing stored", "read failed" and "invalid
    JSON" alike. `set()` and `remove()` propagate the error.

## Recap

- `theme.colors` holds the native tokens **and** the web names; aliases stay in sync.
- `createTheme(mode, overrides)` builds one theme; `createTheme(options)` builds light and
  dark. `primary` regenerates the ramp, `colors` overrides exact values.
- `themePresets` / `getThemePreset` give ready brands; `themeContrast` audits contrast.
- Tokens (`Spacing`, `Radius`, `TypographyScale`, `Shadows`…) and scales (`ZIndex`,
  `Breakpoints`, `Motion`…) are constants; inside React prefer `theme.*`.
- `useThemeMode` controls the mode; `ThemeScope` forces a scheme on a subtree, keeping
  the app's `themeOverrides`.
- Preferences persist through the `StorageAdapter`; `useUserPreferences` setters reject when
  storage fails.

See also: [Theme](../tutorial/theme.md), [Preferences and storage](../tutorial/preferences.md)
and [Icons](icons.md).
