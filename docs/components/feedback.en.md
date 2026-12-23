# Status and feedback

Components that **communicate state**: what happened, what is happening and what is not
there. They all come from `tempest-react-native-sdk/ui`, except `OfflineIndicator`, which
comes from `tempest-react-native-sdk/offline`.

```tsx
import { Alert, Badge, Progress, Spinner, useToast } from 'tempest-react-native-sdk/ui';
```

The `/ui` subpath needs no optional peer beyond the package's required ones (see
[Installation](../installation.md)). `OfflineIndicator` uses `expo-network`, loaded on
demand: without it the device always counts as online (the indicator never shows) and a
development build warns once.

```bash
npx expo install expo-network
```

They group by intent:

- **Messages**: `Alert` (inline), `Banner` (top of the screen) and `Toast` (transient) —
  three scopes of the same idea.
- **Status labels**: `Badge` (fixed status), `Stat` (KPI) and `SyncStatusBadge` (offline
  sync). The removable `Tag` chip lives in [Identity and micro](identity.md#tag).
- **Activity**: `Spinner`, `Progress`, `Skeleton` and `RefreshIndicator`.
- **Screen states**: `EmptyState`, `ErrorState` and `OfflineIndicator`. For full
  permission, error or maintenance screens, see [Ready-made pages](../tutorial/pages.md).

The golden rule: **never leave an async action without feedback** — show a `Spinner` or
`Skeleton` while it runs, a `Toast` or `Alert` when it ends.

!!! tip "`Alert`, `Banner` or `Toast`? Pick by scope"
    `Alert` sits inside the content and stays until the condition changes. `Banner` is a
    persistent notice for the whole screen or app (maintenance, expiring subscription).
    `Toast` is transient and goes away on its own: use it for quick confirmations.

!!! info "Language of the default texts"
    `Alert`, `Banner`, `ErrorState`, `Spinner`, `Progress` and `OfflineIndicator` read the
    `I18nProvider` (keys `tempest.common.close`, `tempest.errorState.*`,
    `tempest.spinner.label`, `tempest.progress.label`, `tempest.offline.*`) and accept
    `locale`; each one's text prop (`closeLabel`, `label`…) wins over the catalog. See
    [i18n](../modules/i18n.md#how-sdk-components-pick-their-language).

## `Alert`

Inline notice tied to a part of the screen: a section error, the result of an operation.
It stays visible until the condition changes.

```tsx
import { useState } from 'react';
import { Alert, Icon, Stack } from 'tempest-react-native-sdk/ui';

export function Notices() {
  const [open, setOpen] = useState(true);

  return (
    <Stack gap={3}>
      <Alert variant="success" title="Saved" description="Your changes were applied." />
      {open ? (
        <Alert
          variant="danger"
          appearance="outline"
          icon={<Icon name="circle-exclamation-point" size={16} />}
          title="Payment failed"
          onClose={() => setOpen(false)}
          closeLabel="Dismiss notice">
          Check the card details and try again.
        </Alert>
      ) : null}
    </Stack>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'neutral' \| 'info' \| 'success' \| 'warning' \| 'danger' \| 'error'` | `'info'` | Tone of the notice. `'error'` is an alias of `'danger'` (the canonical name) and paints the same. |
| `appearance` | `'soft' \| 'solid' \| 'outline'` | `'soft'` | Tinted, filled or bordered. |
| `title` | `ReactNode` | — | Heading. Text is wrapped in a themed `Text`. |
| `description` | `ReactNode` | — | Body. |
| `icon` | `ReactNode` | — | Leading icon. |
| `children` | `ReactNode` | — | Extra content under the description. |
| `onClose` | `() => void` | — | Shows the close button and is called when it is pressed. |
| `closeLabel` | `string` | `tempest.common.close` | Accessible name of the close button; wins over the catalog. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. Other `ViewProps` pass through. |

`Alert` is controlled: it does **not** hide itself when the close button is pressed. You
decide when to remove it, as with `open` in the example.

!!! info "Accessibility per platform"
    `Alert` exposes `role="alert"` with `aria-live="assertive"`, so Android and web
    announce it when it appears. iOS has no live regions: there it is read on focus.
    Unlike the web, the `role` does not change with `variant`.

!!! info "Measured colors"
    As on the web, `soft` and `outline` write with `<status>Fg` (`info` uses the `info*`
    family), and `solid` fills with `<status>Solid` and `<status>OnSolid` (`neutral`:
    `neutralSolid` / `neutralOnSolid`). Every pair clears 4.5:1; `Banner` uses the `soft`
    colors.

## `Banner`

Persistent notice for the top of the screen: staging environment, maintenance window,
expiring subscription.

```tsx
import { Banner, Button } from 'tempest-react-native-sdk/ui';

export function SubscriptionNotice() {
  return (
    <Banner
      variant="warning"
      title="Subscription"
      dismissible
      onDismiss={() => console.log('banner dismissed')}
      action={<Button label="Renew" size="sm" onPress={() => console.log('renew')} />}>
      Your subscription expires in 3 days.
    </Banner>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'info' \| 'success' \| 'warning' \| 'danger' \| 'error'` | `'info'` | Tone (there is no `neutral`). `'error'` is an alias of `'danger'` (the canonical name) and paints the same. |
| `title` | `ReactNode` | — | Title before the description. |
| `children` | `ReactNode` | — | Description. |
| `icon` | `ReactNode` | — | Leading icon. |
| `action` | `ReactNode` | — | Trailing action, usually a `Button`. |
| `dismissible` | `boolean` | `false` | Shows the dismiss button. |
| `onDismiss` | `() => void` | — | Called **after** the banner hides itself. |
| `closeLabel` | `string` | `tempest.common.close` | Accessible name of the dismiss button; wins over the catalog. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in label. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

!!! warning "Dismissal is not controlled"
    As on the web, `Banner` keeps its own state: pressing dismiss hides it, then calls
    `onDismiss`. To bring it back, remount it (for example, by changing its `key`). If you
    need to persist "don't show again", save that in `onDismiss` and stop rendering the
    banner.

The dismiss button is named "Fechar" (or "Close", or the `closeLabel`); `Banner` is a polite
`role="status"` region (`aria-live="polite"`).

## `Badge`

Short, read-only status label next to an item: order status, "new", a count. For a chip
the user removes, use [`Tag`](identity.md#tag).

```tsx
import { Badge, Stack } from 'tempest-react-native-sdk/ui';

export function Badges() {
  return (
    <Stack direction="horizontal" gap={2} wrap>
      <Badge>Draft</Badge>
      <Badge variant="success" dot>Paid</Badge>
      <Badge variant="primary">New</Badge>
      <Badge variant="warning" appearance="outline">Pending</Badge>
      <Badge variant="danger" appearance="solid">Overdue</Badge>
      <Badge variant="info" shape="square" size="sm">Beta</Badge>
    </Stack>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | Badge content; text is wrapped in a `Text`. |
| `label` | `string` | — | Same as `children` (original native name); `children` wins. |
| `variant` | `'neutral' \| 'primary' \| 'success' \| 'warning' \| 'danger' \| 'info'` | `'neutral'` | Tone. |
| `appearance` | `'soft' \| 'solid' \| 'outline'` | `'soft'` | Tinted fill, solid fill or border only. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Padding and text size. |
| `shape` | `'pill' \| 'square'` | `'pill'` | Fully or slightly rounded corners. |
| `dot` | `boolean` | `false` | Status dot before the text, in the tone color (hidden from screen readers). |
| `tone` | `BadgeTone` | — | **Deprecated**: use `variant`. Takes the same tones plus `'accent'` (= `'primary'`). |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |
| `testID` | `string` | — | Test ID. |

!!! info "Web names"
    Same API as the web `Badge` (`children`, `variant`, `appearance`, `size`, `shape`,
    `dot`). `label` and `tone` are the old native names and keep working; the `accent`
    tone is now `primary`, as in `Tag` and `Progress`.

!!! info "Measured colors"
    Every `Badge` text/background pair clears 4.5:1 in the default themes and the
    `themePresets`. In `soft` and `outline` the text uses the tone's readable ink
    (`primaryOnSoft`, `<status>Fg`), not the base color; the `outline` border keeps the
    base color. `solid` uses the `primarySolid` / `primaryOnSolid`, `<status>Solid` /
    `<status>OnSolid` pairs and, for `neutral`, `neutralSolid` / `neutralOnSolid`. See
    [Theme tokens](../modules/theme-tokens.md#text-on-tints-and-outlines).

## `Stat`

KPI card: label, big value, a delta colored by what it means and a supporting line.

```tsx
import { Icon, Stack, Stat } from 'tempest-react-native-sdk/ui';

export function Metrics() {
  return (
    <Stack gap={3}>
      <Stat label="Revenue" value="$12,345" delta="+8.2%" hint="vs. last month" />
      <Stat
        label="Churn rate"
        value="3.1%"
        delta="+0.4 pp"
        higherIsBetter={false}
        icon={<Icon name="chart-column" size={16} />}
      />
      <Stat label="Open tickets" value={42} delta="steady" trend="flat" />
    </Stack>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `ReactNode` | — | Metric name (required). |
| `value` | `ReactNode` | — | Metric value (required). |
| `delta` | `ReactNode` | — | Change shown next to the value. |
| `trend` | `'up' \| 'down' \| 'flat'` | inferred | Direction. Without it, a string `delta` starting with `+` is `up` and with `-`/`−` is `down`. |
| `higherIsBetter` | `boolean` | `true` | Whether going up is good news. |
| `hint` | `ReactNode` | — | Supporting line under the value. |
| `icon` | `ReactNode` | — | Icon next to the label. |
| `style` | `StyleProp<ViewStyle>` | — | Card style. |
| `testID` | `string` | — | Test ID. |

### Polarity: when going up is bad

The delta color depends on **direction** and **polarity**. With `higherIsBetter`
(default), `up` is green and `down` red. For churn, response time or no-show, pass
`higherIsBetter={false}`: then `up` turns red. `flat` is always neutral, and a `delta`
whose direction cannot be inferred (an element, for instance) stays muted.

!!! tip "Interpolation becomes text"
    `label`, `value`, `delta` and `hint` accept strings, numbers and arrays mixing both
    (`['$', total]`); all of that is wrapped in a styled `Text`. React elements render as
    they are.

## `Progress`

Linear progress bar, determinate or indeterminate.

```tsx
import { Progress, Stack } from 'tempest-react-native-sdk/ui';

export function Bars({ uploadProgress }: { uploadProgress: number }) {
  return (
    <Stack gap={4}>
      <Progress value={uploadProgress} label="Uploading file…" showLabel />
      <Progress value={3} max={5} variant="success" aria-label="Steps completed" />
      <Progress indeterminate label="Processing" />
    </Stack>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` | `0` | Value between `0` and `max`. Ignored with `indeterminate`. |
| `max` | `number` | `100` | Upper bound. `max` ≤ 0 draws an empty bar. |
| `variant` | `'primary' \| 'success' \| 'warning' \| 'danger' \| 'error'` | `'primary'` | Fill color. `'error'` is an alias of `'danger'` (the canonical name) and paints the same. |
| `indeterminate` | `boolean` | `false` | Animated bar without a value. |
| `showLabel` | `boolean` | `false` | Shows the rounded percentage above the bar. |
| `label` | `string` | — | Left-aligned descriptor above the bar. |
| `aria-label` | `string` | `label` or `tempest.progress.label` ("Progress") | Accessible name. |
| `aria-labelledby` | `string` | — | `nativeID` of the element that names the bar (Android and web only). |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |
| `testID` | `string` | — | Bar test ID. |

The bar exposes `role="progressbar"` with `aria-valuemin/max/now`. The announced range is
normalized to integers, so fractional or out-of-bounds values read correctly on iOS and
Android.

!!! info "Reduced motion"
    With the OS "reduce motion" setting on, the indeterminate bar stops sweeping and
    becomes a static half-opacity bar. The preference resolves asynchronously: on the
    first mount it may animate for one frame before stopping.

## `Spinner`

Ring loading indicator with preset sizes. It is drawn with `Animated`, so it has the same
size on Android, iOS and web — unlike `ActivityIndicator`, which ignores numeric sizes on
iOS.

```tsx
import { Spinner, Stack } from 'tempest-react-native-sdk/ui';

export function Loading({ loading }: { loading: boolean }) {
  return (
    <Stack gap={4}>
      <Spinner size="sm" />
      <Spinner size="lg" caption="Loading orders…" />
      {loading ? <Spinner overlay caption="Saving" /> : null}
    </Stack>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'` | `'md'` | Diameter: 10, 14, 20, 32 or 48. |
| `label` | `string` | `tempest.spinner.label` ("Loading") | Name read by screen readers; wins over the catalog. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels. |
| `caption` | `ReactNode` | — | Visible caption under the ring. |
| `overlay` | `boolean` | `false` | Centers the spinner over the parent's whole area. |
| `style` | `StyleProp<ViewStyle>` | — | Ring style (or container style, with `caption`/`overlay`). |
| `testID` | `string` | — | Test ID. |

!!! warning "`overlay` covers the parent, not the screen"
    On native, `overlay` uses `position: absolute` in the nearest parent (there is no
    `60vh` minimum height as on the web). Put the spinner inside the container you want to
    cover.

With a text `caption`, the accessible name becomes `"<label>, <caption>"` and the group is
a polite live region: Android and web announce caption changes. With "reduce motion", the
ring keeps turning, slower (one turn every 2 s).

## `Skeleton`

Placeholder block with an opacity pulse, shaped like the content that is still loading.

```tsx
import { Skeleton, Stack } from 'tempest-react-native-sdk/ui';

export function LoadingCard() {
  return (
    <Stack direction="horizontal" gap={3} align="center" aria-busy>
      <Skeleton variant="circle" width={40} />
      <Stack gap={2} style={{ flex: 1 }}>
        <Skeleton variant="text" width="60%" />
        <Skeleton variant="text" width="40%" />
      </Stack>
    </Stack>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'rect' \| 'text' \| 'circle'` | `'rect'` | Shape: block, text line or circle. |
| `width` | `DimensionValue` | row width | Number (dp) or percentage. |
| `height` | `DimensionValue` | token height | Number (dp) or percentage. |
| `style` | `StyleProp<ViewStyle>` | — | Extra style. |
| `testID` | `string` | — | Test ID. |

!!! tip "A circle with one side"
    A native view has no intrinsic size: without `width`, `rect` and `text` fill the row.
    A `circle` given only `width` (or only `height`) mirrors the other side, so
    `width={40}` yields a 40 × 40 circle, not an oval.

!!! warning "Skeletons are invisible to screen readers"
    `Skeleton` is hidden from assistive technology on every platform. Announce loading on
    the container (`aria-busy`, as in the example) or with a `Spinner` `label`. With
    "reduce motion", the pulse never starts.

## `RefreshIndicator`

Pull-to-refresh container: a `ScrollView` with a `RefreshControl` tinted with the theme
accent.

```tsx
import { RefreshIndicator, ThemedText } from 'tempest-react-native-sdk/ui';

export function OrderList({ refetch }: { refetch: () => Promise<void> }) {
  return (
    <RefreshIndicator onRefresh={refetch} label="Refreshing orders">
      <ThemedText>Pull to refresh.</ThemedText>
    </RefreshIndicator>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onRefresh` | `() => void \| Promise<void>` | — | Called on pull and release (required). |
| `children` | `ReactNode` | — | Scrollable content (required). |
| `disabled` | `boolean` | `false` | Turns the gesture off. |
| `label` | `string` | `'Atualizando'` | Spinner title (iOS shows it under the indicator). |
| `threshold` | `number` | — | Accepted for web parity; the OS decides the distance. |
| `style` | `StyleProp<ViewStyle>` | — | `ScrollView` style. Other `ScrollViewProps` pass through. |

When `onRefresh` returns a promise, the indicator stays until it settles — even if it
rejects — and a pull while refreshing is ignored.

!!! info "Web difference"
    Gesture, distance and spinner are the OS ones (`RefreshControl`). On
    react-native-web `RefreshControl` is a no-op: the list scrolls but does not refresh on
    pull. For a `FlatList`, use its own `refreshControl` directly.

## `Toast`

A transient message that hides by itself, fired with `useToast` inside a `ToastProvider`.
The full reference (provider, `ToastApi`, `ToastOptions`, toast behind a `Modal`) lives in
[Overlays → `ToastProvider` and `useToast`](overlay.md#toastprovider-and-usetoast).

## `EmptyState`

The query **worked** and there is nothing: no orders yet, a search with no results. Offer
a way out (create the first item, clear filters).

```tsx
import { Button, EmptyState, Icon } from 'tempest-react-native-sdk/ui';

export function NoOrders({ onCreate }: { onCreate: () => void }) {
  return (
    <EmptyState
      icon={<Icon name="inbox" size={32} />}
      title="No orders"
      description="When your customers place orders, they show up here."
      action={<Button label="New order" onPress={onCreate} />}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `ReactNode` | — | Title (required); text becomes the heading. |
| `description` | `ReactNode` | — | Supporting text. |
| `icon` | `ReactNode` | — | Illustration or icon above the title. |
| `action` | `ReactNode` | — | Call to action, as on the web (a `Button`, a link...). Wins over the pair below. |
| `actionLabel` | `string` | — | Native shortcut: label of a primary `Button` built for you. |
| `onAction` | `() => void` | — | Handler of that button; it shows only with `actionLabel` **and** `onAction`. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

!!! info "Web difference"
    `action` takes any node, as on the web. The `actionLabel` + `onAction` pair is a
    native shortcut that builds the primary `Button`.

!!! tip "Empty state is not an error state"
    `EmptyState` means "it worked and there is nothing" — the action creates the first
    record. `ErrorState` means "it failed" — the action is retrying. Mixing them up makes
    the user create a duplicate record when the network was what failed.

## `ErrorState`

An operation **failed** and the user can try again. Same layout as `EmptyState`, with a
warning icon.

```tsx
import { ErrorState } from 'tempest-react-native-sdk/ui';

export function LoadFailed({ error, refetch }: { error: unknown; refetch: () => void }) {
  return <ErrorState error={error} description="Could not load the orders." onRetry={refetch} />;
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | `tempest.errorState.title` ("Algo deu errado") | Title. |
| `description` | `string` | `tempest.errorState.description` | Body; `''` hides it. |
| `onRetry` | `() => void` | — | Shows a secondary retry button. |
| `retryLabel` | `string` | `tempest.errorState.retry` ("Tentar novamente") | Button label. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in texts; the text props win. |
| `icon` | `ReactNode` | warning triangle | Replaces the default icon. |
| `error` | `unknown` | — | The caught error. When it is a cancellation, nothing renders. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |
| `testID` | `string` | — | Test ID. |

!!! tip "A cancellation is not an error"
    Pass the caught `error`: when its `name` is `AbortError`, `SessionSupersededError` or
    `ResumableUploadSupersededError`, `ErrorState` renders nothing, because the stop was
    intentional (the user left the screen, a new search replaced the previous one). The
    check is by `name`, not `instanceof`, so it works on runtimes without `DOMException`.

## `SyncStatusBadge`

Compact pill with the offline sync state: icon, label and the count of pending mutations.

```tsx
import { Stack, SyncStatusBadge } from 'tempest-react-native-sdk/ui';

export function Status() {
  return (
    <Stack direction="horizontal" gap={2} wrap>
      <SyncStatusBadge />
      <SyncStatusBadge tone="syncing" />
      <SyncStatusBadge tone="pending" pending={3} />
      <SyncStatusBadge tone="offline" iconOnly />
      <SyncStatusBadge tone="error" pending={1} labels={{ error: 'Failed' }} />
    </Stack>
  );
}
```

To follow a sync engine, pass it in `sync`. Any object with `getState()` (returning
`{ phase, pending }`) and `subscribe(listener)` works — the `OfflineSync` from
`createOfflineSync` in `tempest-react-native-sdk/offline` already has this shape, and so
can a store of your own:

```tsx
import type { OfflineSync } from 'tempest-react-native-sdk/offline';
import { SyncStatusBadge, type SyncStatusBadgeSource } from 'tempest-react-native-sdk/ui';

export function NotesSyncStatus({ notesSync }: { notesSync: OfflineSync<{ id: string }> }) {
  return <SyncStatusBadge sync={notesSync} />;
}

export function StoreStatus({ store }: { store: SyncStatusBadgeSource }) {
  return <SyncStatusBadge sync={store} />;
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `'idle' \| 'syncing' \| 'pending' \| 'offline' \| 'error'` | `'idle'` | Dominant tone. Ignored with `sync`. |
| `sync` | `SyncStatusBadgeSource` | — | Engine to observe; `tone` and `pending` come from it. |
| `pending` | `number` | `0` | Queued mutations; shown when `> 0` on `pending`/`error`. |
| `labels` | `Partial<Record<SyncStatusBadgeTone, string>>` | PT-BR | Overrides each tone's label. |
| `showPending` | `boolean` | `true` | Shows the count next to the label. |
| `iconOnly` | `boolean` | `false` | Icon only; the label stays the accessible name. |
| `style` | `StyleProp<ViewStyle>` | — | Pill style. Other `ViewProps` pass through. |

With `sync`, the tone follows the precedence `syncing` → `offline` → `error` → `pending`
→ `idle`: an unknown `phase` with a queue reads as `pending`. The default labels are
`Sincronizado`, `Sincronizando…`, `Pendente`, `Offline` and `Erro`.

## `OfflineIndicator`

A bar shown while the device is offline that confirms when the connection returns; it comes
from `tempest-react-native-sdk/offline` (peer `expo-network`). Props and accessibility in
[Offline → `OfflineIndicator`](../modules/offline.md#offlineindicator).

## Not available on native

| Web | On native |
| --- | --- |
| `NProgress` | Not applicable: it is the browser's page-navigation bar. Use `Progress indeterminate` or the header indicator. |
| `StorageUsage` | Not applicable: depends on the browser Storage API. |
| `PerfHud` | Not applicable: use the React Native dev tools and `/perf`. |
| `UpdatePrompt` | Not applicable: it updates a service worker. On native, see `ForceUpdatePage` in [Ready-made pages](../tutorial/pages.md). |
| `PermissionPage` | Lives in `tempest-react-native-sdk/screens`; see [Ready-made pages](../tutorial/pages.md). |

## Recap

- **Messages**: `Alert` (inline, controlled), `Banner` (top, dismisses itself), `Toast`
  (transient, via `ToastProvider` + `useToast`).
- **Status**: `Badge` (`label` + `tone`), `Stat` (KPI with polarity via
  `higherIsBetter`), `SyncStatusBadge` (presentational with `tone` or bound to an engine
  with `sync`).
- **Activity**: `Spinner` (ring with the same size on every platform), `Progress`
  (determinate or indeterminate), `Skeleton` (invisible to screen readers) and
  `RefreshIndicator` (pull to refresh).
- **Screen**: `EmptyState` for success without data, `ErrorState` for failures (ignores
  cancellations), `OfflineIndicator` for connectivity.
- Default copy comes from the `I18nProvider` catalog (PT-BR with no provider); the label props win.
