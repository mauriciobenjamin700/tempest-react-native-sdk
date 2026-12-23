# Layout

The blocks that give a screen its **structure**: the app frame, the page with its header,
stacks and grids, spacers, safe area and switching layouts by window width. The primitives
come from `tempest-react-native-sdk/ui`; the pieces tied to Expo Router (the tab bar and the
screen with safe area and scrolling) come from `tempest-react-native-sdk/layouts`:

```tsx
import { AppShell, Page, Stack } from 'tempest-react-native-sdk/ui';
import { AppTabs, KeyboardAwareScreen, ScreenLayout } from 'tempest-react-native-sdk/layouts';
```

Neither needs a peer beyond the required ones. The step-by-step with `AppTabs` and
`ScreenLayout` is in the [Tabs and layouts](../tutorial/layouts.md) tutorial; this page is
the reference.

!!! info "Same breakpoints as the web"
    `xs` 480, `sm` 640, `md` 768, `lg` 1024, `xl` 1280 and `2xl` 1536, measured in dp on
    the **window** width (`useWindowDimensions`), so they follow rotation, split screen and
    web resizes. "Mobile" is below `md`, "tablet" from `md` to `lg` and "desktop" from `lg`
    up.

## `AppShell`

The app frame: top bar, side navigation **or** bottom bar, content and footer. On a phone
the side navigation is hidden and the bottom bar shows; from `sidebarBreakpoint` up it is
the other way round.

```tsx
import { useState } from 'react';

import {
  AppBar,
  AppShell,
  BottomNavigation,
  Page,
  Sidebar,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

const SECTIONS = [
  { key: 'home', label: 'Home' },
  { key: 'orders', label: 'Orders' },
];

export default function DashboardScreen() {
  const [section, setSection] = useState('home');

  return (
    <AppShell
      navbar={<AppBar title="Dashboard" />}
      sidebar={<Sidebar items={SECTIONS} value={section} onChange={setSection} />}
      bottomNav={<BottomNavigation items={SECTIONS} value={section} onChange={setSection} />}>
      <Page title={section === 'home' ? 'Home' : 'Orders'}>
        <ThemedText>Section content.</ThemedText>
      </Page>
    </AppShell>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `navbar` | `ReactNode` | — | Top bar (`AppBar`). Always shown. |
| `sidebar` | `ReactNode` | — | Side navigation (`Sidebar`, `NavigationRail`). Only from `sidebarBreakpoint` up. |
| `bottomNav` | `ReactNode` | — | Bottom bar (`BottomNavigation`). Only below `sidebarBreakpoint`. |
| `footer` | `ReactNode` | — | Footer after the content, with the `contentinfo` role. |
| `sidebarBreakpoint` | `'sm' \| 'md' \| 'lg' \| 'xl'` | `'md'` | Width at which the sidebar replaces the bottom bar. |
| `children` | `ReactNode` | — | The content, with the `main` role. |

It also accepts `ViewProps`.

!!! info "Difference from web"
    The web publishes the bottom bar height as a CSS variable; native has no document, so
    the shell applies the safe-area insets to the sidebar, footer and bottom bar itself.
    The shell **neither reads nor drives Expo Router**: pass the active item and the
    handlers to the navigation you put in the slots.

`Sidebar` and [`BottomNavigation`](navigation.md#bottomnavigation) take the same item
list (`key`, `label`, `icon`, `badge`, `href`), so one list feeds both. Inside the slot,
`BottomNavigation` does not repeat the bottom inset the shell already applies.

## `Page`

The wrapper of a screen: a level-1 header (`eyebrow`, `title`, `description`, `actions`),
an optional toolbar row, the content and an optional footer.

```tsx
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { Button, Page, SearchBar, ThemedText } from 'tempest-react-native-sdk/ui';

export default function OrdersScreen() {
  const [query, setQuery] = useState('');

  return (
    <ScrollView>
      <Page
        eyebrow="Sales"
        title="Orders"
        description="Track and filter your orders"
        actions={<Button label="New" size="sm" />}
        toolbar={<SearchBar value={query} onChange={setQuery} placeholder="Search orders" />}
        footer="Updated a moment ago">
        <ThemedText>Order list</ThemedText>
      </Page>
    </ScrollView>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `ReactNode` | — | Title, announced as a level-1 header. |
| `eyebrow` | `ReactNode` | — | Short label above the title. |
| `description` | `ReactNode` | — | Supporting text. |
| `actions` | `ReactNode` | — | Actions at the end of the header. |
| `toolbar` | `ReactNode` | — | Row under the header (search, filters). |
| `footer` | `ReactNode` | — | Page footer. |
| `padded` | `boolean` | `true` | Inner padding. |
| `as` | `'main' \| 'div'` | `'main'` (`'div'` inside `AppShell`) | Accessibility role of the root. |

!!! warning "`Page` does not scroll by itself"
    Put it in a `ScrollView` (as in the example) or a [`ScreenLayout`](#screenlayout) when
    the content can overflow the screen.

## `SectionHeader`

The header of a screen or of a section: `eyebrow`, title, description and actions. It is
what `Page` uses inside. Renders nothing when every slot is empty.

```tsx
import { Badge, Button, SectionHeader } from 'tempest-react-native-sdk/ui';

export function TeamHeader() {
  return (
    <SectionHeader
      level={2}
      eyebrow={<Badge label="Beta" variant="primary" />}
      title="Team"
      description="Who has access to this project"
      actions={<Button label="Invite" size="sm" variant="secondary" />}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `ReactNode` | — | Title, with `accessibilityRole="header"`. |
| `eyebrow` | `ReactNode` | — | Label above the title. An element (a `Badge`) renders as is. |
| `description` | `ReactNode` | — | Text under the title. |
| `actions` | `ReactNode` | — | Trailing slot. |
| `level` | `1` to `6` | `2` | Semantic level (`aria-level`); does not change the look. |
| `align` | `'start' \| 'center'` | `'start'` | Alignment of the text block. |
| `id` | `string` | — | `nativeID` of the title. |
| `style` / `testID` | — | — | Style and test ID. |

!!! info "Difference from web"
    The web `Section` wrapper (which wires `aria-labelledby` to the title) is not ported:
    React Native has no such id wiring. Use `SectionHeader` directly.

## `Container`

A page-level horizontal container: centered, capped by `size`, with side padding that grows
with the window (16dp on phones, 24dp from 768, 32dp from 1024).

```tsx
import { Container, ThemedText } from 'tempest-react-native-sdk/ui';

export function NarrowContent() {
  return (
    <Container size="md">
      <ThemedText>Text with a comfortable reading width on tablets.</ThemedText>
    </Container>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `'sm' \| 'md' \| 'lg' \| 'xl' \| 'full'` | `'lg'` | Max width: 640, 768, 1024, 1280 or unbounded. |

It accepts every `ViewProps`. Loose text in `children` becomes a themed `Text`.

## `Stack`

A vertical or horizontal flex stack, with `gap` on the 4dp scale. `direction` and `gap`
accept one value per device shape.

```tsx
import { Button, Stack } from 'tempest-react-native-sdk/ui';

export function FormButtons() {
  return (
    <Stack
      direction={{ mobile: 'vertical', tablet: 'horizontal' }}
      gap={3}
      justify="end"
      align="stretch">
      <Button label="Cancel" variant="secondary" />
      <Button label="Save" />
    </Stack>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `direction` | `ResponsiveValue<'vertical' \| 'horizontal'>` | `'vertical'` | Direction. |
| `gap` | `ResponsiveValue<number \| string>` | `2` (8dp) | Number = 4dp steps; string = `'24px'` or `'1.5rem'`. |
| `align` | `'start' \| 'center' \| 'end' \| 'stretch'` | — | `alignItems`. |
| `justify` | `'start' \| 'center' \| 'end' \| 'between'` | — | `justifyContent`. |
| `wrap` | `boolean` | `false` | Wrapping. |

It accepts every `ViewProps`. `<Stack>Total: {n}</Stack>` works: loose text becomes a
`Text`.

!!! warning "A numeric `gap` is a scale step, not a pixel"
    `gap={6}` is **24dp**. In development, a number above 12 (48dp) warns once, because it
    is almost always a pixel value written by reflex. For pixels on purpose, pass
    `gap="24px"`. Units like `%`, `vh` and `calc()` do not exist on native and result in
    no gap.

### `ResponsiveValue`

`ResponsiveValue<T>` is `T` or `{ mobile?: T; tablet?: T; desktop?: T }`. `mobile` is the
base and larger shapes inherit upwards: `{ mobile: 1, desktop: 3 }` gives 1 on phones and
tablets and 3 on desktop. The type is exported so you can type your own props.

## `Grid`

A column grid. React Native has no CSS grid, so children are laid out in rows of `columns`
cells sized by flex weight; the last row is padded with empty cells to keep the width.

```tsx
import { Card, For, Grid, ThemedText } from 'tempest-react-native-sdk/ui';

const STATS = ['Orders', 'Customers', 'Revenue', 'Average ticket'];

export function StatsGrid() {
  return (
    <Grid columns={{ mobile: 2, desktop: 4 }} gap={3}>
      <For each={STATS}>
        {(label) => (
          <Card>
            <ThemedText>{label}</ThemedText>
          </Card>
        )}
      </For>
    </Grid>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` | `ResponsiveValue<number \| string>` | `2` | Number of columns or a template (`'1fr 2fr'`, `'repeat(auto-fill, minmax(160px, 1fr))'`). |
| `gap` | `ResponsiveValue<number \| string>` | `4` (16dp) | Same rule as `Stack`. |

!!! note "Why `Stack` uses `2` and `Grid` uses `4`"
    Those are the web defaults (`Stack` `gap = 2`, `Grid` `gap = 4`): a stack groups items
    that belong together, a grid spaces cards apart. Pass `gap` to match them.

!!! info "Difference from web"
    Each item takes one cell (no `span`). A template string is approximated with flex
    weights; `repeat(auto-fill | auto-fit, minmax(Npx, 1fr))` is resolved against the
    measured grid width. Arrays, `Fragment`s and `For` become one cell per item; any other
    component returning several elements fills one cell.

!!! warning "Changing the column count remounts the cells"
    Rotating the device and going from 2 to 4 columns remounts the cells: field state
    inside them is lost. Keep it outside the grid.

## `Divider`

A separator line: horizontal between blocks (with vertical spacing set by `spacing`) or
vertical between the items of a row. With `label`, the line splits around the text.

```tsx
import { View } from 'react-native';
import { Divider, ThemedText } from 'tempest-react-native-sdk/ui';

export function Sections() {
  return (
    <>
      <ThemedText>Personal details</ThemedText>
      <Divider spacing="lg" />
      <ThemedText>Address</ThemedText>
      <Divider label="or" />
      <Divider variant="dashed" label="Optional" align="start" />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <ThemedText>Edit</ThemedText>
        <Divider orientation="vertical" spacing="sm" />
        <ThemedText>Delete</ThemedText>
      </View>
    </>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Direction. A vertical line stretches to the row height. |
| `variant` | `'solid' \| 'dashed'` | `'solid'` | Line style; `dashed` uses `borderStrong`. |
| `label` | `ReactNode` | — | Text or node between two lines (horizontal only). |
| `align` | `'start' \| 'center' \| 'end'` | `'center'` | Where `label` sits. |
| `spacing` | `'none' \| 'sm' \| 'md' \| 'lg'` | `'md'` | Margin on both sides of the line (vertical when horizontal, and vice versa). |
| `style` | `StyleProp<ViewStyle>` | — | Line style (the container's, with `label`). |
| `testID` | `string` | — | Test ID. |

Accessibility: `role="separator"` with `aria-orientation`, which react-native-web renders as
a real separator. On iOS and Android the line takes no focus, so screen readers skip it; a
`label` is read as text.

!!! info "Difference from web"
    Same API as the web, plus `spacing`. There is no `dotted`.

## `Spacer`

A flex spacer that pushes its siblings to the ends of a flex container. It is a typed
`<View style={{ flex: 1 }} />`, hidden from screen readers.

```tsx
import { View } from 'react-native';

import { Button, Spacer } from 'tempest-react-native-sdk/ui';

export function Toolbar() {
  return (
    <View style={{ flexDirection: 'row' }}>
      <Button label="Cancel" variant="ghost" />
      <Spacer />
      <Button label="Save" />
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `axis` | `'both' \| 'x' \| 'y'` | `'both'` | Axis it grows along. |
| `style` | `StyleProp<ViewStyle>` | — | Extra style. |

## `Center`

Centers its children horizontally, vertically or both. To center vertically, give it a
`minHeight` (or a parent with a height).

```tsx
import { Center, Spinner } from 'tempest-react-native-sdk/ui';

export function LoadingBlock() {
  return (
    <Center minHeight={240}>
      <Spinner label="Loading" />
    </Center>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `axis` | `'both' \| 'horizontal' \| 'vertical'` | `'both'` | Axis. |
| `minHeight` | `DimensionValue` | — | A number in dp, `'%'` or `'auto'`. |
| `fullWidth` | `boolean` | `true` | Takes the parent's full width. |

!!! info "Difference from web"
    `minHeight` does not understand CSS units like `'100vh'`; use `flex: 1` on the parent
    or `useWindowDimensions().height`.

## `AspectRatio`

Keeps a fixed ratio for media. The box takes the parent's full width and stretches each
direct child to 100% width and height.

```tsx
import { AspectRatio, Image } from 'tempest-react-native-sdk/ui';

export function Cover({ url }: { url: string }) {
  return (
    <AspectRatio ratio={16 / 9}>
      <Image src={url} alt="Course cover" contentFit="cover" />
    </AspectRatio>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `ratio` | `number` | `16 / 9` | Width ÷ height. Non-positive values fall back to the default. |

!!! tip "Native images have no size until loaded"
    On Android and iOS, a remote image starts at size zero. `AspectRatio` solves it: it
    reserves the space before loading, with no layout jump.

## `SafeArea`

Applies the safe-area insets (notch, status bar, home indicator, Android navigation bar)
as padding on the chosen edges.

```tsx
import { AppBar, SafeArea } from 'tempest-react-native-sdk/ui';

export function TopBar() {
  return (
    <SafeArea edges={['left', 'right']}>
      <AppBar title="Profile" safeArea={false} />
    </SafeArea>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `edges` | `SafeAreaEdge[]` | all four | `'top' \| 'right' \| 'bottom' \| 'left'`. |
| `inline` | `boolean` | — | Accepted for parity (`display: contents` on web); no effect. |

It accepts `ViewProps`. It needs a `SafeAreaProvider` above, which `TempestProvider` and
Expo Router already mount. On web under Expo Router the insets are zero.

## `Show` and `Hide`

Render their children only when the window width matches the condition. `Hide` is the
inverse of `Show`.

```tsx
import { Hide, Show, Sidebar, ThemedText } from 'tempest-react-native-sdk/ui';

export function ResponsiveNav() {
  return (
    <>
      <Show above="md">
        <Sidebar items={[{ key: 'home', label: 'Home' }]} value="home" />
      </Show>
      <Hide above="md">
        <ThemedText>Use the tabs below to navigate.</ThemedText>
      </Hide>
      <Show only={['lg', 'xl', '2xl']}>
        <ThemedText>Visible on large windows only.</ThemedText>
      </Show>
    </>
  );
}
```

| Prop | Type | Description |
| --- | --- | --- |
| `above` | `Breakpoint` | Width `>=` the breakpoint. |
| `below` | `Breakpoint` | Width `<` the breakpoint. |
| `only` | `Breakpoint \| Breakpoint[]` | Only on these breakpoints; wins over `above`/`below`. |

`Breakpoint` is `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl' \| '2xl'`, exported from `/ui` (and
`/hooks`). To read the width in code, use `useBreakpoint` from
`tempest-react-native-sdk/hooks`: it is the same implementation `Show`, `Hide`, `Stack` and
`Grid` read, so everything switches at the same width.

!!! tip "Hiding means unmounting"
    `Show`/`Hide` **unmount** their children; they do not hide them with a style. Inner
    state is lost when crossing the breakpoint (rotation, split screen).

## `AppTabs`

The Expo Router tab navigator, from `tempest-react-native-sdk/layouts`. On Android and iOS
it draws a floating pill-shaped bar at the bottom; on web, a top header with the brand and
the tabs. Use it in a group's `_layout.tsx`.

```tsx title="src/app/(tabs)/_layout.tsx"
import { AppTabs, type AppTabItem } from 'tempest-react-native-sdk/layouts';
import { Icon } from 'tempest-react-native-sdk/ui';

const TABS: AppTabItem[] = [
  {
    name: 'index',
    href: '/',
    label: 'Home',
    renderIcon: ({ color, size }) => <Icon name="house" color={color} size={size} />,
  },
  {
    name: 'settings',
    href: '/settings',
    label: 'Settings',
    renderIcon: ({ color, size }) => <Icon name="settings" color={color} size={size} />,
  },
];

export default function TabsLayout() {
  return <AppTabs tabs={TABS} brandName="My app" />;
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tabs` | `AppTabItem[]` | — | `name` (route in the group), `href`, `label`, `renderIcon({ color, size, focused })`. |
| `brandName` | `string` | — | **Web only**: brand in the header on wide windows; without it the header shows no brand. |
| `webHeaderRight` | `ReactNode` | — | **Web only**: actions at the end of the header. |

!!! info "Web-only props"
    On web, without `brandName`, the header starts straight with the tabs (up to the
    previous release it showed `'Tempest SDK'`). On Android and iOS both web props are
    ignored, so the same `_layout.tsx` serves every platform.

!!! info "`AppTabs` or `BottomNavigation`?"
    `AppTabs` is an Expo Router **navigator** (routes + layout): each tab is a route of the
    group. [`BottomNavigation`](navigation.md#bottomnavigation) is the web's items/value
    component, for the `bottomNav` slot of `AppShell` or any bar you control. The `AppTabs`
    icon is drawn only in the native bar; the web shows the labels only.

## `ScreenLayout`

The standard screen from `/layouts`: a `SafeAreaView` with the chosen edges, optional
scrolling (with `keyboardShouldPersistTaps="handled"`) and inner padding. To lift the form
with the keyboard, wrap it in [`KeyboardAwareScreen`](#keyboardawarescreen).

```tsx title="src/app/(tabs)/settings.tsx"
import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
import { SectionHeader, Switch } from 'tempest-react-native-sdk/ui';

export default function SettingsScreen() {
  return (
    <ScreenLayout edges={['top', 'left', 'right']}>
      <SectionHeader level={1} title="Settings" />
      <Switch label="Notifications" defaultChecked />
    </ScreenLayout>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `scrollable` | `boolean` | `true` | Wraps the content in a `ScrollView`. |
| `padded` | `boolean` | `true` | Inner padding. |
| `edges` | `Edge[]` | `['top', 'left', 'right', 'bottom']` | Edges with safe area. |
| `style` | `StyleProp<ViewStyle>` | — | Style of the `SafeAreaView`. |
| `contentContainerStyle` | `StyleProp<ViewStyle>` | — | Style of the inner content view. |

!!! tip "Inside `AppTabs`, drop `bottom`"
    The native tab bar already applies the bottom inset. In a tab, pass
    `edges={['top', 'left', 'right']}` so the space is not added twice.

## `KeyboardAwareScreen`

Keeps a form above the virtual keyboard: a `flex: 1` `KeyboardAvoidingView` with
`behavior="padding"` on iOS **and** Android, as the Expo keyboard guide recommends (on iOS
the keyboard covers the app; on Android Expo apps are edge-to-edge, so the window no
longer shrinks on its own). On the web it is a `flex: 1` `View`: the browser already
resizes.

```tsx title="src/app/sign-up.tsx"
import { KeyboardAwareScreen, ScreenLayout } from 'tempest-react-native-sdk/layouts';
import { Button, Input } from 'tempest-react-native-sdk/ui';

export default function SignUpScreen() {
  return (
    <KeyboardAwareScreen>
      <ScreenLayout>
        <Input label="Name" />
        <Input label="E-mail" keyboardType="email-address" autoCapitalize="none" />
        <Input label="Notes" multiline />
        <Button label="Send" />
      </ScreenLayout>
    </KeyboardAwareScreen>
  );
}
```

With the keyboard open, the screen shrinks and the `ScreenLayout` `ScrollView` scrolls to
the last field. It works the same around an `AuthPage` or a `Chat`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `behavior` | `'padding' \| 'height' \| 'position'` | `'padding'` | How the screen makes room for the keyboard. |
| `keyboardVerticalOffset` | `number` | `0` | Height of what sits above the screen, such as the navigation header (`useHeaderHeight()`). |
| `enabled` | `boolean` | `true` | Turns the adjustment off without unmounting. |
| `style` | `StyleProp<ViewStyle>` | — | Added to `flex: 1`. |

It also accepts `ViewProps`.

!!! warning "Do not combine it with `softwareKeyboardLayoutMode: "pan"`"
    With `pan` in `app.json`, Android moves the window and `padding` lifts the content
    again: the field moves up twice.

## `BootScreen`

A full screen with the theme background and a centered `Spinner`, shown while the app
starts (for example, while preferences are read from storage).

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';

import { BootScreen } from 'tempest-react-native-sdk/layouts';

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 300);
    return () => clearTimeout(timer);
  }, []);

  if (!ready) return <BootScreen label="Getting the app ready" />;
  return <Stack />;
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | "Carregando" (`tempest.bootScreen.label`) | Accessible name of the indicator. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Language of the default `label`. English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `style` / `testID` | — | — | Container style and test ID. |

!!! info "Native splash"
    On Android and iOS, the `expo-splash-screen` splash normally covers this screen: call
    `SplashScreen.preventAutoHideAsync()` at module scope in the root `_layout.tsx` and
    `SplashScreen.hide()` once the app is ready. The web has no native splash, so there
    `BootScreen` is what the user sees.

## Not available on native

| Web | On native |
| --- | --- |
| `Footer` | Not applicable: a website footer. Use the `footer` slot of `AppShell`/`Page`. |
| `ScrollArea` | Not applicable: `ScrollView`/`FlatList` already scroll natively. |
| `Resizable` | Not applicable: pointer-resizable panels. |
| `Section` | Use `SectionHeader`. |

## Recap

- `AppShell` swaps the sidebar for a bottom bar at `md`; it does not navigate, it frames.
- `Page` and `SectionHeader` give the header; `Page` does not scroll, put it in a
  `ScrollView` or `ScreenLayout`.
- `Container`, `Stack`, `Grid`, `Spacer`, `Center` and `AspectRatio` are the primitives; a
  numeric `gap` counts 4dp steps and `ResponsiveValue` changes a value per device.
- `SafeArea`, `Show` and `Hide` handle insets and breakpoints.
- `/layouts` brings `AppTabs` (route tabs, with an optional web `brandName`), `ScreenLayout` and
  `BootScreen`.
