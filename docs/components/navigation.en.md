# Navigation

Components that show **where the user is** and **where they can go**: the top bar, the
tablet side navigation, the phone bottom bar, content tabs, a step indicator, a multi-step
flow and pagination. They all come from `tempest-react-native-sdk/ui`:

```tsx
import { AppBar, Sidebar, Tabs } from 'tempest-react-native-sdk/ui';
```

`/ui` needs no peer beyond the required ones (`expo-router`,
`react-native-safe-area-context`, `react-native-svg`...), which you installed in
[Installation](../installation.md).

!!! info "The SDK does not navigate for you"
    No component on this page calls Expo Router. They take the active item (`value`,
    `activeId`, `current`) and report the choice (`onChange`, `onBack`); switching screens
    is your code's job, with `router.push`/`router.back` or whichever navigator you use.
    The exception is `AppTabs`, which **is** an Expo Router navigator and therefore lives in
    `/layouts` (see [Layout](layout.md#apptabs) and the
    [Tabs and layouts](../tutorial/layouts.md) tutorial).

## `AppBar`

The top bar of a screen: a leading area (back button or brand), the title and trailing
actions. It already applies the top safe area, so it needs no `SafeAreaView` around it.

```tsx
import { router } from 'expo-router';
import { View } from 'react-native';

import { AppBar, Button } from 'tempest-react-native-sdk/ui';

export default function ProfileScreen() {
  return (
    <View style={{ flex: 1 }}>
      <AppBar
        title="Profile"
        showBack
        onBack={router.back}
        backLabel="Back"
        actions={<Button label="Save" size="sm" variant="ghost" />}
      />
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `ReactNode` | — | Title. Text becomes a one-line `Text` announced as a level-1 header. |
| `showBack` | `boolean` | `false` | Shows the back button (only with `onBack` on Android/iOS). |
| `onBack` | `() => void` | — | Back action. No default on native; on web it falls back to `history.back()`. |
| `backLabel` | `string` | `tempest.appBar.back` ("Back") | Accessible name of the back button; wins over the catalog. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels. |
| `backIcon` | `ReactNode` | SDK arrow | Replaces the back icon. |
| `leading` | `ReactNode` | — | Replaces the whole leading area (back + brand). |
| `brand` | `ReactNode` | — | Brand next to the back button, on one line. |
| `actions` | `ReactNode` | — | Trailing actions. |
| `centered` | `boolean` | `false` | Centers the title, balancing both sides by their measured width. |
| `tone` | `'surface' \| 'primary' \| 'inverse' \| 'transparent'` | `'surface'` | Bar color. |
| `bordered` | `boolean` | `true` | Bottom border. |
| `safeArea` | `boolean` | `true` | Applies the top inset (and the side insets outside `AppShell`). |
| `sticky` | `boolean` | — | Accepted for parity; does nothing on native. |

It also accepts every `ViewProps` (`style`, `testID`...).

!!! warning "No `onBack`, no back button"
    On Android and iOS there is no history to pop, so `showBack` without `onBack`
    **renders nothing** instead of a dead button. Pass `router.back` (Expo Router) or your
    navigator's `goBack`.

!!! info "Difference from web"
    `sticky` has no effect: render the bar **outside** the `ScrollView` and it stays on
    top. `tone="inverse"` swaps the theme `text`/`background` tokens, but components in
    `actions` keep the page theme. `backLabel` defaults to the Portuguese "Voltar": set it
    in an English app.

!!! tip "Accessibility"
    The title is announced as a header and, on Android and web, as a polite live region:
    changing the title reads the new value. The back button is 40dp with a 4dp `hitSlop`, a
    48dp touch target.

## `Sidebar`

Side navigation for tablet and desktop windows. Use it with `<Show above="md">` or in the
`sidebar` slot of [`AppShell`](layout.md#appshell). The header and footer stay pinned while
the list scrolls.

```tsx
import { router, usePathname, type Href } from 'expo-router';

import { Badge, Icon, Sidebar, type SidebarEntry } from 'tempest-react-native-sdk/ui';

const ITEMS: SidebarEntry<Href & string>[] = [
  { type: 'section', key: 'monitor', label: 'Monitoring' },
  { key: '/overview', label: 'Overview', icon: <Icon name="house" size={20} /> },
  {
    key: '/alerts',
    label: 'Alerts',
    icon: <Icon name="bell" size={20} />,
    badge: <Badge label="3" variant="danger" />,
  },
  { type: 'separator', key: 'sep' },
  { key: '/settings', label: 'Settings', icon: <Icon name="settings" size={20} /> },
];

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar
      header="Dashboard"
      items={ITEMS}
      match="route"
      value={pathname}
      onChange={(key) => router.push(key)}
      accessibilityLabel="Side navigation"
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `SidebarEntry<K>[]` | — | Items, sections (`type: 'section'`) and separators (`type: 'separator'`). |
| `value` | `string` | — | Active key (`match="key"`) or the current route (`match="route"`). |
| `match` | `'key' \| 'route'` | `'key'` | With `'route'`, lights the item whose `href` (or `key`) is the longest path covering `value`. |
| `onChange` | `(key: K) => void` | — | Called with the `key` of the pressed item. |
| `header` | `ReactNode` | — | Pinned top. Text becomes a themed `Text`. |
| `footer` | `ReactNode` | — | Pinned bottom. |
| `collapsed` | `boolean` | `false` | Icons only; section labels are hidden. |
| `width` | `number \| string` | `240` | Open width: dp, `'240px'` or a percentage. |
| `collapsedWidth` | `number \| string` | `64` | Collapsed width. |
| `accessibilityLabel` | `string` | `tempest.sidebar.label` ("Side navigation") | Name of the navigation landmark; wins over the catalog. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels. |

Each `SidebarItem` has `key`, `label`, and optionally `icon`, `badge`, `disabled` and
`href`.

!!! info "Difference from web"
    `href` **is not rendered as a link**: React Native has no anchor and the SDK does not
    depend on the router. It only feeds `match="route"`; navigation happens in `onChange`.
    String widths only understand `px` and percentages.

!!! tip "Typed routes"
    `Sidebar` and `NavigationRail` are generic in the key (`K`). With `typedRoutes` on in
    `app.json`, literal keys in `items` reach `onChange` with the same type, and
    `router.push(key)` compiles without `as Href`. For a list kept in a constant (or one with
    sections), annotate it: `SidebarEntry<Href & string>[]`, as in the example. Without an
    annotation `K` is `string`, as before.

### Active item from the route: `activeNavKey`

`match="route"` uses the same rule `activeNavKey` exports. Use the function when the
component only understands `value` as a key, like `NavigationRail`:

```tsx
import { activeNavKey } from 'tempest-react-native-sdk/ui';

export const active = activeNavKey('/dashboard/tips/42', ['/dashboard', '/dashboard/tips']);
```

`active` is `'/dashboard/tips'`: the **longest** key covering the path wins, on a segment
boundary (`/users` covers `/users/3` but not `/users-admin`). Query string, hash and
trailing slash are ignored, `/` is active only on `/`, and when nothing matches the result
is `''` (never `undefined`), ready to go straight into a `value`.

## `NavigationRail`

Compact navigation column, with the icon above the label, for tablets. The active item
gets the accent color.

```tsx
import { router, usePathname } from 'expo-router';

import { Icon, NavigationRail, activeNavKey } from 'tempest-react-native-sdk/ui';

const KEYS = ['/inbox', '/reports', '/settings'];

export function AppRail() {
  const pathname = usePathname();

  return (
    <NavigationRail
      value={activeNavKey(pathname, KEYS)}
      onChange={(key) => router.push(key)}
      labelVisibility="selected"
      items={[
        { key: '/inbox', label: 'Inbox', icon: <Icon name="inbox" />, badge: '4' },
        { key: '/reports', label: 'Reports', icon: <Icon name="chart-column" /> },
        { key: '/settings', label: 'Settings', icon: <Icon name="settings" /> },
      ]}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `NavigationRailItem<K>[]` | — | `key`, `label`, `icon?`, `badge?`, `disabled?`. |
| `value` | `string` | — | Key of the active item (required). |
| `onChange` | `(key: K) => void` | — | Called when an item is pressed (required). |
| `labelVisibility` | `'all' \| 'selected' \| 'none'` | `'all'` | Which labels show. With `'none'` the label is still the accessible name. |
| `header` | `ReactNode` | — | Top of the column (a FAB, the brand). |
| `footer` | `ReactNode` | — | Bottom of the column. |
| `accessibilityLabel` | `string` | `tempest.navigationRail.label` ("Side navigation") | Landmark name; wins over the catalog. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels. |

!!! warning "Icons do not inherit color"
    In CSS the icon would inherit the active item's color; in React Native it does not.
    To color the active icon, tint it yourself, e.g.
    `<Icon name="inbox" color={active ? theme.colors.primary : undefined} />`.

!!! info "`NavigationRail` is not a bottom bar"
    It is vertical. On a phone, the bottom bar is [`BottomNavigation`](#bottomnavigation)
    (or the `AppTabs` navigator from `/layouts`); for a horizontal options bar inside a
    screen, use [`SegmentedControl`](actions.md#segmentedcontrol).

## `BottomNavigation`

Bottom tab bar for phones, made for the `bottomNav` slot of
[`AppShell`](layout.md#appshell). Each item stacks an icon over its label; the active one
gets the accent color. Use 3 to 5 items.

```tsx
import { router, usePathname } from 'expo-router';

import { BottomNavigation, Icon } from 'tempest-react-native-sdk/ui';

export function AppBottomNav() {
  const pathname = usePathname();

  return (
    <BottomNavigation
      match="route"
      value={pathname}
      onChange={(key) => router.push(key)}
      items={[
        { key: '/', label: 'Home', icon: <Icon name="house" /> },
        { key: '/inbox', label: 'Inbox', icon: <Icon name="inbox" />, badge: 4 },
        { key: '/settings', label: 'Settings', icon: <Icon name="settings" /> },
      ]}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `BottomNavigationItem<K>[]` | — | `key`, `label`, `icon?`, `badge?`, `disabled?`, `href?`. Same contract as `Sidebar`. |
| `value` | `string` | — | Key of the active item, or the current route with `match="route"`. |
| `match` | `'key' \| 'route'` | `'key'` | With `'route'`, lights the item whose `href` (or `key`) is the longest path covering `value`. |
| `onChange` | `(key: K) => void` | — | Called when an enabled item is pressed. |
| `showLabels` | `boolean` | `true` | Shows the label under the icon. Without it, the label is still the accessible name. |
| `accessibilityLabel` | `string` | `tempest.bottomNavigation.label` ("Main navigation") | Name of the tab list; wins over the catalog. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels. |

It also accepts `ViewProps`. Outside `AppShell`, the bar applies the bottom and side
safe-area insets itself; inside the `bottomNav` slot it leaves that to the shell.

!!! info "Difference from web"
    The web renders a `nav` of links with `aria-current="page"`. On native the bar is a
    `tablist` whose items are `tab`s with `selected` on the active one, which VoiceOver and
    TalkBack announce as "tab, selected, 1 of 3". `href` does not become a link: it only
    feeds `match="route"`, and navigation is yours, in `onChange`. On the web, the arrow
    keys, `Home` and `End` move the focus between tabs.

!!! warning "Icons do not inherit color"
    As with `NavigationRail`, tint the active item's icon yourself if it should follow the
    accent color.

## `Tabs`

**Content** tabs inside one screen (they do not touch routes). Only the active panel is
mounted. When the tabs do not fit, the list scrolls horizontally and the active tab is
scrolled into view.

```tsx
import { useState } from 'react';

import { Tabs, ThemedText } from 'tempest-react-native-sdk/ui';

export function OrderTabs() {
  const [tab, setTab] = useState('info');

  return (
    <Tabs
      activeId={tab}
      onChange={setTab}
      variant="pill"
      items={[
        { id: 'info', label: 'Details', content: <ThemedText>Order details</ThemedText> },
        { id: 'items', label: 'Items', content: 'Item list' },
        { id: 'audit', label: 'History', content: 'No events', disabled: true },
      ]}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `TabItem[]` | — | `id`, `label`, `content`, `disabled?`. |
| `activeId` | `string` | — | Active tab (controlled mode). |
| `defaultId` | `string` | first enabled | Initial tab (uncontrolled mode). |
| `onChange` | `(id: string) => void` | — | Called when the tab changes. |
| `variant` | `'underline' \| 'pill'` | `'underline'` | Look. |
| `activation` | `'automatic' \| 'manual'` | `'automatic'` | Arrow-key navigation on web; no effect on touch. |
| `style` | `StyleProp<ViewStyle>` | — | Root style. |
| `testID` | `string` | — | Test ID. |

!!! tip "Panel state"
    Since only the active panel is mounted, text typed in a tab is lost when switching.
    Keep that state above `Tabs` (in the parent, a form provider or a store).

!!! info "`Tabs` vs `AppTabs`"
    `Tabs` swaps content inside the same screen. For tabs that are **routes** (the app's
    main bar), use `AppTabs` from `/layouts`.

## `SegmentedControl`

A strip of mutually exclusive options to switch a list view (Day/Week/Month) or act as the
bottom bar of `AppShell`. Full reference in
[Actions → `SegmentedControl`](actions.md#segmentedcontrol).

## `Stepper`

Linear step indicator: steps before `current` render as completed, the one at `current`
as active and the rest as upcoming.

```tsx
import { Stepper } from 'tempest-react-native-sdk/ui';

export function CheckoutProgress({ step }: { step: number }) {
  return (
    <Stepper
      current={step}
      steps={[
        { label: 'Cart' },
        { label: 'Shipping', description: 'Address and delivery time' },
        { label: 'Payment' },
      ]}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `steps` | `StepItem[]` | — | `label` and `description?`. |
| `current` | `number` | — | 0-based index of the active step. |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Direction. |
| `onStepClick` | `(index: number) => void` | — | Makes each step pressable. Without it, it is only an indicator. |
| `style` | `StyleProp<ViewStyle>` | — | Root style. |

!!! info "Vertical below 640dp"
    A horizontal `Stepper` in a window narrower than `sm` (640dp) switches to the vertical
    layout so labels do not squeeze into narrow columns. On a portrait phone, expect the
    vertical one.

!!! warning "`onStepClick` skips steps"
    The non-clickable default is on purpose: in a gated flow, jumping ahead skips the
    gates. If you need gates, use `Wizard`.

## `Wizard`

A complete multi-step flow: the `Stepper` on top, the body of **one** step at a time and
Back/Next buttons that respect each step's validation (async included).

```tsx
import { useState } from 'react';

import { Input, ThemedText, Wizard, useToast } from 'tempest-react-native-sdk/ui';

export function SignUpWizard() {
  const toast = useToast();
  const [name, setName] = useState('');

  return (
    <Wizard
      locale="en"
      onComplete={async () => {
        await new Promise((resolve) => setTimeout(resolve, 500));
        toast.success('Account created!');
      }}
      steps={[
        {
          id: 'name',
          label: 'Name',
          validate: () => name.trim().length > 1,
          content: <Input label="Your name" value={name} onChangeText={setName} />,
        },
        {
          id: 'photo',
          label: 'Photo',
          optional: true,
          content: (controls) => (
            <ThemedText onPress={() => void controls.next()}>Skip this step</ThemedText>
          ),
        },
        { id: 'review', label: 'Review', content: <ThemedText>All good, {name}?</ThemedText> },
      ]}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `steps` | `WizardStep[]` | — | `id`, `label`, `description?`, `content`, `validate?`, `optional?`. |
| `activeIndex` | `number` | — | Active step (controlled mode). |
| `defaultActiveIndex` | `number` | `0` | Initial step (uncontrolled). |
| `onStepChange` | `(index, step) => void` | — | Called on every step change. |
| `onComplete` | `() => void \| Promise<void>` | — | Called when the last step passes validation. |
| `nextLabel` / `backLabel` / `finishLabel` | `string` | `tempest.wizard.next` / `.back` / `.finish` | Button labels; win over the catalog. |
| `optionalLabel` | `string` | `tempest.wizard.optional` ("(optional)") | Suffix on the description of optional steps. |
| `clickableSteps` | `boolean` | `false` | Lets the indicator be pressed. Forward jumps validate every step in between. |
| `renderActions` | `(controls: WizardControls) => ReactNode` | — | Replaces the button row. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels (`en`/`en-*` for English); skips the catalog. |
| `style` | `StyleProp<ViewStyle>` | — | Root style. |

`content` can be a function that receives `WizardControls` (`activeIndex`, `step`,
`validating`, `isFirst`, `isLast`, `next()`, `back()`, `goTo(index)`), handy for a "skip"
link inside the step. The same object reaches `renderActions`.

!!! tip "`validate` can be async"
    While the `validate` (or `onComplete`) promise runs, Next is disabled with a `Spinner`
    beside its label. A `validate` that throws counts as "cannot advance", and going back
    cancels any pending transition.

!!! warning "Only the active step is mounted"
    As with `Tabs`, what was typed in a step is lost when leaving it if the state lives in
    the body. In the example, `name` lives in the parent component.

!!! info "Difference from web"
    The native `Button` has no `loading` prop, so the pending state disables the button
    and shows the `Spinner` as its `leftIcon`. Labels come from the `locale` prop or,
    without it, from the `I18nProvider` language.

## `Pagination`

Numeric pagination controls: a summary ("240 results"), previous/next arrows, numbers with
`…` and, optionally, the page size.

```tsx
import { useState } from 'react';

import { Pagination } from 'tempest-react-native-sdk/ui';

export function OrdersPager() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  return (
    <Pagination
      locale="en"
      page={page}
      totalPages={Math.ceil(240 / pageSize)}
      totalItems={240}
      onPageChange={setPage}
      pageSize={pageSize}
      onPageSizeChange={(size) => {
        setPageSize(size);
        setPage(1);
      }}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `page` | `number` | — | Current page (1-based). |
| `totalPages` | `number` | — | Number of pages. |
| `onPageChange` | `(page: number) => void` | — | Called with the new page. |
| `totalItems` | `number` | — | With it, the summary reads "N results"; without it, "Page X of Y". |
| `pageSize` | `number` | — | Current size; merged into the options if missing. |
| `onPageSizeChange` | `(size: number) => void` | — | Shows the page-size control. |
| `pageSizeOptions` | `number[]` | `[10, 25, 50, 100]` | Offered sizes. |
| `siblingCount` | `number` | `3` | Pages kept around the current one (about `siblingCount + 4` buttons). |
| `compactOnMobile` | `boolean` | `true` | Below 640dp shows only `‹` / `›` and the summary. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the `tempest.pagination.*` texts (`en`/`en-*` for English); skips the catalog. |
| `style` | `StyleProp<ViewStyle>` | — | Root style. |

With a single page and no `onPageSizeChange`, the component renders nothing.

!!! tip "Mobile-first app"
    The `compactOnMobile` default hides the numbers and the size control on a phone. In an
    app built for phones, pass `compactOnMobile={false}`: the numbers stay and scroll
    horizontally.

!!! info "Difference from web"
    There is no `<select>` on native: the size control is a row of radio chips labelled
    "25 / page". For long lists on a phone, consider infinite scrolling with `FlatList`
    instead of pagination.

## Not available on native

| Web | On native |
| --- | --- |
| `Navbar` | Use `AppBar`. |
| `Breadcrumbs` | Not applicable: mobile navigation is a stack with a back button. |
| `NavigationMenu` / `Menubar` | Not applicable: use Expo Router (`AppTabs`, stack) and `DropdownMenu`. |

## Recap

- `AppBar` is the top bar; pass `onBack={router.back}` to get the back button.
- `Sidebar` and `NavigationRail` are for wide windows; combine them with `Show`/`AppShell`
  and light the item with `match="route"` or `activeNavKey(usePathname(), keys)`.
- `BottomNavigation` is the phone's bottom bar, in the `bottomNav` slot of `AppShell`,
  with the same item list as `Sidebar`.
- `Tabs` and `SegmentedControl` swap content inside a screen; route tabs are `AppTabs`.
- `Stepper` only shows progress; `Wizard` drives the flow with per-step validation.
- `Pagination` has the summary, numbers and page size, compact on phones by default.
- None of them navigates by itself: routing belongs to your code.
