# Data

**Data** components present collections — many entities of the same type — in a way that
reads well on a phone. The choice depends on _how many_ items there are and _how_ people
move through them: scroll a short list (`DataList`), scroll thousands of rows without
jank (`VirtualList`), open sections on demand (`Accordion`), follow events over time
(`Timeline`), move cards between columns (`Kanban`) or filter what shows up
(`FilterBar`).

Everything on this page comes from the `/ui` subpath:

```tsx
import { DataList, VirtualList, FilterBar } from 'tempest-react-native-sdk/ui';
```

`/ui` needs no optional peer. Two pieces use peers that are **already required** at the
SDK root: `Sparkline` draws with `react-native-svg` and `Kanban` drag uses
`react-native-gesture-handler`. If your app does not have them yet:

```bash
npx expo install react-native-svg react-native-gesture-handler
```

To fetch the data from an API before showing it, see the tutorial
[Data with /http and /query](../tutorial/data.md).

| Component | Use for | Typical volume |
| --- | --- | --- |
| `DataList` | Typed list, with an optional expandable panel | tens to a few hundred |
| `VirtualList` | Thousands of fixed-height rows | 500+ items |
| `ListTile` / `ListSection` | Settings and menu rows, grouped in a card | any |
| `Accordion` | Expandable sections (FAQ, details) | a few sections |
| `DescriptionList` | Label → value pairs of one record | a few pairs |
| `Timeline` | Sequence of events over time | any |
| `TreeView` | Navigable hierarchy (categories, permissions) | tens to hundreds |
| `BarList` | Ranked distribution (users per plan) | up to ~10 rows |
| `Sparkline` | Shape of a series next to the number | 5 to ~100 points |
| `Masonry` | Uneven-height cards in columns | tens |
| `Markdown` / `CodeBlock` | Rich text and code snippets | any |
| `Kanban` | Cards in columns, reorderable | tens of cards |
| `Transfer` | Pick a subset out of a catalogue | tens |
| `Scheduler` | Events on a time grid | a day to a week |
| `Carousel` | One slide at a time, with arrows and dots | a few slides |
| `FilterBar` / `FilterPanel` | Filter the collection, locally or on the server | any |

!!! info "Web difference: there is no `Table`, `DataTable` or `VirtualTable`"
    A table with columns does not fit a phone's width. On native each row becomes a list
    item: `Table` and `DataTable` become [`DataList`](#datalist) (with `renderExpanded`
    and [`formatCell`](#formatcell) replacing the expandable row and the column
    `format`) and `VirtualTable` becomes [`VirtualList`](#virtuallist). The filtering
    `DataTable` did by itself moves to [`FilterBar` + `applyFilters`](#filters).

## `DataList`

Generic, typed list: you pass the `items` and say how to draw each one in `renderItem`.
Every item renders at once (like the web `<ul>`), so it is meant for moderately sized
collections. Plain text returned by `renderItem` is wrapped in a themed `Text`.

```tsx
import { DataList, EmptyState } from 'tempest-react-native-sdk/ui';

type Order = { id: string; customer: string; total: number; latencyMs: number };

const ORDERS: Order[] = [
  { id: 'p1', customer: 'Ada', total: 120.5, latencyMs: 4321 },
  { id: 'p2', customer: 'Grace', total: 89, latencyMs: 980 },
];

export function OrdersScreen() {
  return (
    <DataList
      items={ORDERS}
      keyExtractor={(order) => order.id}
      renderItem={(order) => `${order.customer} · $${order.total}`}
      empty={<EmptyState title="No orders" description="New orders show up here." />}
    />
  );
}
```

### Expandable row

Pass `renderExpanded` and every item gets a chevron button that opens a detail panel
right below it. Expansion is **uncontrolled** by default; to control it, pass
`expandedKeys` **and** `onExpandedChange` together — the `DataListExpandProps` type
rejects one without the other at compile time.

```tsx
import { useState } from 'react';
import { DataList, type DataListKey, formatCell, ThemedText } from 'tempest-react-native-sdk/ui';

type Order = { id: string; customer: string; total: number; latencyMs: number };

const ORDERS: Order[] = [
  { id: 'p1', customer: 'Ada', total: 120.5, latencyMs: 4321 },
  { id: 'p2', customer: 'Grace', total: 89, latencyMs: 980 },
];

export function ExpandableOrders() {
  const [open, setOpen] = useState<DataListKey[]>([]);

  return (
    <DataList
      items={ORDERS}
      keyExtractor={(order) => order.id}
      expandedKeys={open}
      onExpandedChange={setOpen}
      expandLabel={(order) => `Details of ${order.customer}'s order`}
      renderItem={(order) => order.customer}
      renderExpanded={(order) => (
        <ThemedText type="small">
          {`Latency: ${String(formatCell(order.latencyMs, 'duration-ms', 'en-US'))}`}
        </ThemedText>
      )}
    />
  );
}
```

The tutorial shows the same pattern wired to a real API in
[Expandable lists and formatters](../tutorial/data.md#expandable-lists-and-formatters).

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `items` | `readonly T[]` | — | The collection; one list item per entry. |
| `renderItem` | `(item: T, index: number) => ReactNode` | — | Contents of each item. Text becomes a themed `Text`. |
| `keyExtractor` | `(item: T, index: number) => DataListKey` | index | Stable key. Also identifies the item in `expandedKeys`. |
| `renderExpanded` | `(item: T, index: number) => ReactNode` | — | Detail panel. Turns on the expand button. |
| `expandLabel` | `(item: T, index: number) => string` | `"Show details for row N"` (key `tempest.dataTable.expandRow`) | Accessible name of the expand button. |
| `expandedKeys` | `readonly DataListKey[]` | — | Open keys (controlled mode). Requires `onExpandedChange`. |
| `onExpandedChange` | `(keys: DataListKey[]) => void` | — | Receives the next list of open keys. Requires `expandedKeys`. |
| `empty` | `ReactNode` | `null` | Rendered instead of the list when `items` is empty. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |
| `itemStyle` | `StyleProp<ViewStyle>` | — | Style of every item (there is no CSS selector to reach the `<li>`). |

`DataList` also accepts the container `ViewProps` (`testID`, `accessibilityLabel`…).
`DataListKey` is `string | number`.

!!! tip "Without `keyExtractor`, the key is the index"
    Fine for a list that never changes, but removing an item in the middle makes the
    open panel "jump" to its neighbour. With expansion, always pass `keyExtractor`.

!!! warning "Thousands of items? Use `VirtualList`"
    `DataList` mounts every item. For long lists switch to
    [`VirtualList`](#virtuallist), which mounts only the visible window.

!!! info "Web difference"
    `className` becomes `style`, the `<ul>` attributes become `ViewProps` and
    `itemStyle` is new. The default expand-button label comes from `I18nProvider` when
    there is one; without it, PT-BR (or English when the locale is `en`).

## `formatCell`

Formats a field value for display with the same declarative formats as the web
`DataTable` column `format`. Numeric strings (`"4321"`) are coerced; an absent or
non-numeric value becomes `"—"`.

```tsx
import { View } from 'react-native';
import { formatCell, ThemedText } from 'tempest-react-native-sdk/ui';

export function FormatCellExamples() {
  return (
    <View>
      <ThemedText>{formatCell(4321, 'duration-ms', 'en-US')}</ThemedText>
      <ThemedText>{formatCell(0.125, 'percent', 'en-US')}</ThemedText>
      <ThemedText>{formatCell(1_250_000, 'compact', 'en-US')}</ThemedText>
      <ThemedText>{formatCell('1234.5', 'number', 'en-US')}</ThemedText>
      <ThemedText>{formatCell(null, 'number')}</ThemedText>
      <ThemedText>{formatCell(true, (active: boolean) => (active ? 'Active' : 'Inactive'))}</ThemedText>
    </View>
  );
}
```

| Parameter | Type | Default | What it does |
| --- | --- | --- | --- |
| `value` | `TValue` | — | The raw field value. |
| `format` | `DataListCellFormat<TValue>` | — | `'duration-ms'`, `'percent'`, `'compact'`, `'number'` or a `(value) => ReactNode` function. |
| `locale` | `string` | `'pt-BR'` | BCP 47 locale for number formatting. |

Returns `ReactNode`. `DataListNumericFormat` is the union of the four named formats.

!!! info "Web difference"
    The signature is `formatCell(value, format, locale)`. On the web it is
    `formatCell(format, value, row, locale)`, because there the table has columns and
    rows; here it does not.

!!! tip "The default locale is `pt-BR`"
    Pass `'en-US'` (or your app's locale) explicitly in an English app. Inside a
    template string, wrap the result in `String(...)`, since it is a `ReactNode` to
    allow custom formatters.

## `VirtualList`

**Fixed-height** virtual list on top of `FlatList`: only the visible window (plus a
buffer) is mounted, so thousands of rows stay light on Android, iOS and web. Since every
row has `itemHeight`, `FlatList` gets `getItemLayout` and jumps anywhere without
measuring.

```tsx
import { VirtualList } from 'tempest-react-native-sdk/ui';

type Log = { id: string; message: string };

const LOGS: Log[] = Array.from({ length: 5000 }, (_, index) => ({
  id: String(index),
  message: `Event #${index + 1}`,
}));

export function LogsScreen() {
  return (
    <VirtualList
      items={LOGS}
      itemHeight={44}
      height={400}
      label="Server logs"
      getKey={(log) => log.id}
      renderItem={(log) => log.message}
    />
  );
}
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `items` | `readonly T[]` | — | The collection. |
| `itemHeight` | `number` | — | Height of **every** row, in dp. |
| `renderItem` | `(item: T, index: number) => ReactNode` | — | Draws one row. Text becomes a themed `Text`. |
| `height` | `DimensionValue` | — | Height of the scroll viewport (`400`, `"50%"`, `"auto"`). |
| `overscan` | `number` | `4` | Extra rows above/below the window. Becomes the `FlatList` `windowSize`. |
| `getKey` | `(item: T, index: number) => string \| number` | index | Stable key per row. |
| `label` | `string` | — | Accessible name of the list. |
| `style` | `StyleProp<ViewStyle>` | — | `FlatList` style. A `height` here is overridden by `height`. |

!!! warning "Inside a `ScrollView`, use a numeric `height`"
    The list always sets `nestedScrollEnabled` (without it Android hands every vertical
    drag to the outer `ScrollView`). With a **numeric** `height` windowing keeps working
    and React Native's nesting warning goes away. With `"50%"` or `"auto"` inside
    another scroller the warning is logged on purpose: make the list the screen's
    scroller instead.

!!! tip "Memoize `renderItem`"
    Every row is memoized. An inline `renderItem` re-renders every row on each render;
    with `useCallback`, only the rows entering the window render.

!!! info "Rows of different heights"
    `VirtualList` assumes a fixed height. For rows of varying heights use React
    Native's `FlatList` directly.

## `ListTile` and `ListSection`

`ListTile` is the classic settings-screen row: title, subtitle, a value on the right and
slots for an icon or a control. `ListSection` groups several of them in a card with a
title and a footer, like the grouped lists of iOS and Android.

```tsx
import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Icon, ListSection, ListTile, Switch } from 'tempest-react-native-sdk/ui';

export function SettingsScreen() {
  const [notifications, setNotifications] = useState(true);

  return (
    <View>
      <ListSection title="Account" footer="Your e-mail is not shown to other users.">
        <ListTile
          title="E-mail"
          value="ada@example.com"
          leftSlot={<Icon name="user" size={20} />}
        />
        <ListTile
          title="Plan"
          subtitle="Renews on Jan 12"
          value="Pro"
          showChevron
          onPress={() => router.push('/plan')}
        />
      </ListSection>
      <ListSection title="Preferences">
        <ListTile
          title="Notifications"
          rightSlot={<Switch accessibilityLabel="Notifications" checked={notifications} onChange={setNotifications} />}
        />
        <ListTile title="Export data" subtitle="Available on the Pro plan" disabled />
      </ListSection>
    </View>
  );
}
```

`ListTile` props:

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `title` | `string` | — | Main text. |
| `subtitle` | `string` | — | Secondary line below the title. |
| `value` | `string` | — | Value on the right (e.g. the current plan). |
| `leftSlot` | `ReactNode` | — | Icon or avatar on the left. |
| `rightSlot` | `ReactNode` | — | Control on the right (e.g. `Switch`). |
| `showChevron` | `boolean` | `false` | Shows `›` at the end, hinting navigation. |
| `trailingIcon` | `ReactNode` | — | Replaces the chevron with another node. |
| `onPress` | `PressableProps['onPress']` | — | Makes the row a button (`accessibilityRole="button"`). |
| `disabled` | `boolean` | `false` | Dims the row and blocks presses. |
| `style` | `StyleProp<ViewStyle>` | — | Row style. |
| `testID` | `string` | — | Test ID. |

`ListSection` props: `title?: string`, `footer?: string`, `style?` and `children` (the
rows).

!!! tip "A row with a `Switch` needs no `onPress`"
    When the control sits in `rightSlot`, leave the row without `onPress`: the press
    belongs to the `Switch`, and the row does not become a competing second button. Give
    the control an `accessibilityLabel`, because it does not inherit the row title.

## `Accordion`

Sections that open and close, built from `Collapsible`. By default only one stays open
at a time; with `multiple`, several. Works controlled (`value` + `onChange`) or
uncontrolled (`defaultValue`).

```tsx
import { useState } from 'react';
import { Accordion } from 'tempest-react-native-sdk/ui';

export function FaqScreen() {
  const [open, setOpen] = useState<string[]>(['shipping']);

  return (
    <Accordion
      value={open}
      onChange={setOpen}
      multiple
      items={[
        { id: 'shipping', title: 'How long does shipping take?', children: 'Up to 5 business days.' },
        { id: 'returns', title: 'Can I return the product?', children: 'Yes, within 30 days.' },
        { id: 'crypto', title: 'Do you accept crypto?', children: 'Coming soon.', disabled: true },
      ]}
    />
  );
}
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `items` | `AccordionItem[]` | — | `{ id, title, children, disabled? }`. |
| `multiple` | `boolean` | `false` | Allows several open sections. |
| `value` | `string[]` | — | Open ids (controlled). |
| `defaultValue` | `string[]` | `[]` | Initially open ids (uncontrolled). |
| `onChange` | `(openIds: string[]) => void` | — | Receives the next list of open ids. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |
| `testID` | `string` | — | Each trigger gets `${testID}-${item.id}`. |

!!! info "Accessibility"
    Each trigger is a button with `aria-expanded` and `aria-disabled`. Unlike the web,
    there is no ↑↓/Home/End navigation: on a phone the screen reader already walks the
    triggers in order.

## `DescriptionList`

Label → value pairs of **one** record (a customer card, order details). React Native
has no `<dl>`, so each pair is a `listitem` and the label carries `role="term"`, so the
screen reader reads "label, value" in order.

```tsx
import { DescriptionList, ThemedText } from 'tempest-react-native-sdk/ui';

export function CustomerSummary() {
  return (
    <DescriptionList
      items={[
        { term: 'Name', description: 'Ada Lovelace' },
        { term: 'Tax ID', description: '123.456.789-00' },
        { term: 'Status', description: <ThemedText themeColor="success">Active</ThemedText> },
      ]}
    />
  );
}
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `items` | `DescriptionListItem[]` | — | `{ term: ReactNode, description: ReactNode }`, one row each. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

It also accepts the container `ViewProps`.

## `Timeline`

Vertical timeline: activity feed, order tracker, audit log. Each entry has a marker
(color or icon), a title, an optional description and a meta column on the right.

```tsx
import { Icon, Timeline } from 'tempest-react-native-sdk/ui';

export function OrderTracking() {
  return (
    <Timeline
      items={[
        { id: '1', title: 'Order placed', meta: '10:24' },
        { id: '2', title: 'Payment approved', meta: '10:25', marker: 'success' },
        {
          id: '3',
          title: 'Out for delivery',
          description: 'Expected today, by 6 PM',
          meta: '14:02',
          marker: 'warning',
          icon: <Icon name="truck" size={12} />,
        },
      ]}
    />
  );
}
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `items` | `TimelineItem[]` | — | Entries, in display order. |
| `connector` | `boolean` | `true` | Line connecting the markers. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

`TimelineItem`: `id`, `title`, `description?`, `meta?`, `icon?` and `marker?`
(`TimelineMarker`: `'primary' | 'success' | 'warning' | 'danger' | 'neutral'`, default
`'primary'`).

!!! info "Accessibility"
    The list is a `role="list"` of `listitem`s; markers and the connector are hidden
    from assistive technology. Write the state in the `title` or `description` — the
    marker color alone is not read.

!!! info "Icon color per tone"
    Each marker paints a measured pair: `primarySolid` / `primaryOnSolid`,
    `<status>Solid` / `<status>OnSolid` and, for `neutral`, `textSecondary` with the icon
    in `surface`. A text `icon` (`"✓"`, `"!"`) takes that color and clears 3:1 (the icon
    minimum) in both themes; it used to be always white and fell to 1.67:1 on the dark
    `warning` marker.

## `TreeView`

Accessible tree for hierarchical data: categories, permissions, folders. A node with
`children` is a branch (even with an empty array); without `children`, a leaf.

```tsx
import { useState } from 'react';
import { type TreeNode, TreeView } from 'tempest-react-native-sdk/ui';

const CATEGORIES: TreeNode[] = [
  {
    id: 'sales',
    label: 'Sales',
    children: [
      { id: 'orders', label: 'Orders' },
      { id: 'returns', label: 'Returns', disabled: true },
    ],
  },
  { id: 'stock', label: 'Stock', children: [] },
];

export function CategoriesScreen() {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <TreeView
      nodes={CATEGORIES}
      label="Categories"
      defaultExpandedIds={['sales']}
      selectedId={selected}
      onSelect={(node) => setSelected(node.id)}
      strings={{ expand: 'Expand', collapse: 'Collapse' }}
    />
  );
}
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `nodes` | `TreeNode[]` | — | Root nodes. |
| `expandedIds` | `string[]` | — | Open branches (controlled). |
| `defaultExpandedIds` | `string[]` | `[]` | Initially open branches (uncontrolled). |
| `onExpandedChange` | `(expandedIds: string[]) => void` | — | Next list of open branches. |
| `selectedId` | `string \| null` | — | Selected node (controlled). `null` = none. |
| `defaultSelectedId` | `string \| null` | `null` | Initial selection (uncontrolled). |
| `onSelect` | `(node: TreeNode) => void` | — | Called when an enabled node is selected. |
| `toggleOnSelect` | `boolean` | `true` | Selecting a branch also toggles it. |
| `label` | `string` | — | Accessible name of the tree. |
| `strings` | `Partial<TreeActionLabels>` | `tempest.treeView.expand` / `.collapse` ("Expand" / "Collapse") | Names of the accessibility actions (native only); win over the catalog. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

`TreeNode`: `id` (unique across the whole tree), `label`, `children?`, `icon?`,
`disabled?`.

!!! info "Language of the action names"
    The action names follow the `I18nProvider`: the catalog's `tempest.treeView.expand` /
    `.collapse` keys, else English under an `en` locale and Portuguese otherwise. `strings`
    renames them per tree; see [i18n](../modules/i18n.md#how-sdk-components-pick-their-language).

!!! info "Web difference"
    On Android and iOS, opening and closing a branch are **accessibility actions**
    (TalkBack/VoiceOver list them); `strings` renames those actions and has no web
    counterpart. The chevron is a separate touch target that toggles without selecting.
    `aria-level` only reaches assistive technology on react-native-web; on a phone the
    depth is visual only. Arrow keys work on web and with a hardware keyboard.

## `BarList`

Ranked distribution — users per plan, errors per endpoint, sales per category. Label,
proportional bar, value and, optionally, the share of the total.

```tsx
import { BarList } from 'tempest-react-native-sdk/ui';

const PLANS = [
  { label: 'Free', value: 128 },
  { label: 'Pro', value: 32 },
  { label: 'Team', value: 16 },
  { label: 'Enterprise', value: 4 },
  { label: 'Partner', value: 2 },
];

export function PlansCard() {
  return (
    <BarList
      items={PLANS}
      valueFormatter={(n) => `${n} active`}
      showPercentage
      max={3}
      otherLabel="Other"
    />
  );
}
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `items` | `readonly BarListItem[]` | — | `{ label, value, color? }`. Non-finite values are dropped. |
| `valueFormatter` | `(value: number) => string` | the number as-is | How the value is shown. |
| `showPercentage` | `boolean` | `false` | Shows the share of the total next to the value. |
| `sort` | `'desc' \| 'asc' \| 'none'` | `'desc'` | Ordering; `'none'` keeps the given order. |
| `max` | `number` | — | Keeps at most N rows. |
| `otherLabel` | `string` | — | Aggregates what `max` cut into one row with this label. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

!!! info "Width and percentage are different numbers, on purpose"
    Bar width is relative to the **largest** row, so the biggest one fills the track.
    The percentage is the share of the **total**. A negative value draws no bar and
    reports 0%, but the number stays in the list; the total counts positive values only.

!!! note "`otherLabel` only aggregates when more than one row is left over"
    If `max` cuts a single row, it shows with its own name instead of becoming "Other".

!!! tip "It is a list, not a picture"
    The container has the list role and each row reads as one sentence ("Free, 128
    active, 62%") from the visible text; the bar is hidden from the screen reader.
    Colors come from `useChartColors`, the same palette as the charts; a per-item
    `color` wins.

### `buildBarListRows`

The `BarList` arithmetic without drawing anything: sorts, truncates and measures the
rows (`percentage`, `width`, `index`). Useful for a legend, a table or an export with the
same math.

```tsx
import { View } from 'react-native';
import { buildBarListRows, ThemedText } from 'tempest-react-native-sdk/ui';

const PLANS = [
  { label: 'Free', value: 128 },
  { label: 'Pro', value: 32 },
  { label: 'Team', value: 16 },
  { label: 'Enterprise', value: 4 },
  { label: 'Partner', value: 2 },
];

export function PlansLegend() {
  const rows = buildBarListRows({ items: PLANS, max: 3, otherLabel: 'Other' });

  return (
    <View>
      {rows.map((row) => (
        <ThemedText key={row.label}>{`${row.label}: ${row.percentage.toFixed(0)}%`}</ThemedText>
      ))}
    </View>
  );
}
```

It takes `BuildBarListRowsOptions` (`items`, `sort?` = `'desc'`, `max?`, `otherLabel?`)
and returns `BarListRow[]` (each `BarListItem` plus `percentage`, `width` and `index`).

## `Sparkline`

Tiny inline chart: shape only, no axes, no legend, drawn with `react-native-svg`. Put it
next to the number it explains.

```tsx
import { View } from 'react-native';
import { Sparkline, ThemedText } from 'tempest-react-native-sdk/ui';

export function RevenueKpi() {
  const last7 = [12, 18, 15, 22, 19, 27, 31];

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <ThemedText type="subtitle">$31k</ThemedText>
      <Sparkline
        data={last7}
        variant="area"
        width={120}
        height={32}
        valueFormatter={(v) => `$${v}k`}
        locale="en"
      />
      <Sparkline data={last7} variant="bar" min={0} max={40} locale="en" />
    </View>
  );
}
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `data` | `readonly number[]` | — | The series, in order. Non-finite values are skipped. |
| `width` | `number` | `88` | Drawing width, in px. |
| `height` | `number` | `24` | Drawing height, in px. |
| `variant` | `'line' \| 'area' \| 'bar'` | `'line'` | Which mark to draw. |
| `color` | `string` | first chart series color | Mark color. |
| `showEnd` | `boolean` | `true` for `line`/`area` | Dot on the last value. |
| `min` / `max` | `number` | the series extremes | Pins the axis, to compare several sparklines. |
| `valueFormatter` | `(value: number) => string` | — | Formats the values of the accessible description. |
| `label` | `string` | generated sentence | Accessible name; replaces the automatic description. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the automatic description (`tempest.sparkline.*`). See [i18n](../modules/i18n.md#how-sdk-components-pick-their-language). |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

!!! warning "To compare lines, pin `min` and `max`"
    Each sparkline scales to its own series. Two lines side by side with different
    scales tell a false story; pass the same `min`/`max` to all of them.

!!! info "Accessibility"
    The sparkline is an image (`accessibilityRole="image"`) with a sentence describing
    direction, ends and extremes. With no axis or legend, that is the only reading
    available outside sight. The sentence follows the `I18nProvider` (keys
    `tempest.sparkline.*`).

## `Masonry`

Uneven-height cards packed into columns with an even bottom edge. Each card reports its
height through `onLayout` and goes into the shortest column. The column count follows
the **container width**, not the window's — a gallery inside a sheet stays narrow.

```tsx
import { View } from 'react-native';
import { Image, Masonry, ThemedText } from 'tempest-react-native-sdk/ui';

type Photo = { id: string; url: string; caption: string };

export function GalleryScreen({ photos }: { photos: Photo[] }) {
  return (
    <Masonry items={photos} itemKey={(photo) => photo.id} columns={{ 0: 2, 700: 3 }} gap={8}>
      {(photo) => (
        <View>
          <Image src={photo.url} alt={photo.caption} style={{ width: '100%', aspectRatio: 1 }} />
          <ThemedText type="caption">{photo.caption}</ThemedText>
        </View>
      )}
    </Masonry>
  );
}
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `items` | `readonly T[]` | — | What to lay out. |
| `children` | `(item: T, index: number) => ReactNode` | — | Draws one card. |
| `itemKey` | `(item: T, index: number) => string \| number` | index | Stable key per card. |
| `columns` | `number \| Record<number, number>` | `{ 0: 1, 640: 2, 1024: 3 }` | Fixed count or a "from this width up, N columns" map. |
| `gap` | `number` | `theme.spacing.lg` | Gap between cards, in dp. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

!!! tip "The first frame is never blank"
    Before measuring, cards are dealt in order with equal weight; once the heights
    arrive the layout is redone. Only a changed height triggers another render.

!!! warning "It is not virtualized"
    Every card stays mounted. For hundreds of photos prefer a `FlatList` with
    `numColumns`.

## `Markdown`

Renders Markdown from a node tree — never from an HTML string — with the web SDK's
parser. Supports ATX headings, paragraphs, emphasis (`**`, `*`/`_`, `~~`), inline code,
links, images, hard breaks, fenced code, block quotes, lists (nested), GFM tables and
thematic breaks.

```tsx
import { type Href, router } from 'expo-router';
import { Linking } from 'react-native';
import { Markdown } from 'tempest-react-native-sdk/ui';

const NOTES = `## What's new in 2.0

- **Dark mode** on every screen
- Export to \`CSV\`

See the [full changelog](https://example.com/changelog).

\`\`\`ts
const total = items.reduce((sum, item) => sum + item.price, 0);
\`\`\`
`;

export function WhatsNewScreen() {
  return (
    <Markdown
      source={NOTES}
      locale="en"
      onLinkPress={(href) => {
        if (href.startsWith('/')) router.push(href as Href);
        else Linking.openURL(href).catch(() => undefined);
      }}
    />
  );
}
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `source` | `string` | — | The Markdown source. |
| `headingOffset` | `number` | `2` | Heading level the document's `#` maps to. On native it only picks the size. |
| `highlightCode` | `boolean` | `true` | Renders fenced code with `CodeBlock` (copy, line numbers). |
| `showLineNumbers` | `boolean` | `false` | Numbers the lines of fenced code. |
| `linkProps` | `Omit<TextProps, 'children' \| 'onPress'>` | — | Extra props for every link `Text`. |
| `onLinkPress` | `(href: string) => void` | `Linking.openURL` | Receives the vetted URL when a link is pressed. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the words the renderer adds (`tempest.markdown.table` and the `CodeBlock`/`CopyButton` keys, which get the raw prop). See [i18n](../modules/i18n.md#how-sdk-components-pick-their-language). |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

The `MarkdownBlock`, `MarkdownInline` and `MarkdownAlign` types describe the parsed
tree. The same parser ships in `/ui`:
`parseMarkdown(source)` returns the document's `MarkdownBlock[]` and `parseInline(text)`
one line's `MarkdownInline[]`, to pull a table of contents out of the headings or render
the tree your own way:

```tsx
import { parseMarkdown } from 'tempest-react-native-sdk/ui';

export function headingsOf(source: string): string[] {
  return parseMarkdown(source).flatMap((block) =>
    block.type === 'heading'
      ? [block.children.map((node) => (node.type === 'text' ? node.value : '')).join('')]
      : []
  );
}
```

!!! warning "Links go through a scheme allowlist"
    Only `http`, `https`, `mailto`, `tel`, `sms` and relative URLs become links; images
    also accept raster `data:image`. `[click](javascript:alert(1))` renders as plain
    text, and raw HTML is shown as characters, never interpreted. User content is safe
    to render.

!!! info "Web difference"
    `linkProps` are `Text` props (no `target`/`rel`); a link opens through
    `onLinkPress`, which calls `Linking.openURL` by default. Images in a paragraph
    become full-width blocks (16:9, `contain`), since their size is unknown until
    loaded.

## `CodeBlock`

Read-only code sample: syntax colors, optional line numbers and a copy button. Long
lines scroll sideways (unless `wrap`) and the text is selectable.

```tsx
import { CodeBlock } from 'tempest-react-native-sdk/ui';

const SNIPPET = `import { Button } from 'tempest-react-native-sdk/ui';

export function Save() {
  return <Button title="Save" />;
}`;

export function CodeSample() {
  return (
    <CodeBlock
      code={SNIPPET}
      language="tsx"
      filename="src/components/Save.tsx"
      showLineNumbers
      highlightLines={[4]}
      maxHeight={280}
      locale="en"
    />
  );
}
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `code` | `string` | — | The source. Leading and trailing blank lines are trimmed. |
| `language` | `string` | — | Grammar name or alias (`ts`, `bash`, `json`…). Unknown = plain text. |
| `filename` | `ReactNode` | — | Shown in the header, usually a path. |
| `showLineNumbers` | `boolean` | `false` | Numbers the lines. |
| `highlightLines` | `readonly number[]` | — | 1-based lines to highlight. |
| `copyable` | `boolean` | `true` | Shows the copy button. |
| `maxHeight` | `number` or a percentage (`"50%"`) | — | Caps the height; the body scrolls past it. |
| `wrap` | `boolean` | `false` | Wraps long lines instead of scrolling sideways. |
| `label` | `string` | language or file name | Accessible name of the region. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the copy button (`tempest.copyButton.*`) and the region name (`tempest.codeBlock.*`) — both follow the same value. See [i18n](../modules/i18n.md#how-sdk-components-pick-their-language). |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

The known languages (`CodeLanguage`) are `typescript`, `javascript`, `tsx`, `jsx`,
`json`, `css`, `html`, `bash`, `python` and `sql`, with aliases such as `ts`, `js`, `sh`,
`shell`, `py`, `xml` and `scss`. `Token` and `TokenKind` describe the tokenizer output.

!!! info "One `locale` for the whole block"
    `CodeBlock` forwards its raw `locale` prop to the `CopyButton`, so the region name and
    the copy button never mix languages. Without the prop both follow the
    `I18nProvider` and read the catalog keys (`tempest.codeBlock.*`,
    `tempest.copyButton.*`); with no provider, pt-BR.

!!! tip "Copying uses `expo-clipboard`"
    The button is a `CopyButton`, which is already one of the SDK's required peers.

## `Kanban`

Board of columns with cards, reorderable within a column and movable across columns by
a **long-press drag** or by the **accessibility actions** each card offers (move
up/down, to the previous/next column). The board changes nothing by itself: `onMove`
reports the intent once and you apply it, usually with `applyKanbanMove`.

```tsx
import { useState } from 'react';
import { applyKanbanMove, Kanban, type KanbanColumn } from 'tempest-react-native-sdk/ui';

const INITIAL_COLUMNS: KanbanColumn[] = [
  {
    id: 'todo',
    title: 'To do',
    cards: [
      { id: 'c1', content: 'Write tests' },
      { id: 'c2', content: 'Review PR' },
    ],
  },
  { id: 'doing', title: 'Doing', cards: [] },
  { id: 'done', title: 'Done', cards: [], locked: true },
];

export function BoardScreen() {
  const [columns, setColumns] = useState(INITIAL_COLUMNS);

  return (
    <Kanban
      columns={columns}
      onMove={(move) => setColumns((current) => applyKanbanMove(current, move))}
      label="Sprint 42"
      emptyLabel="Drag a card here"
      locale="en"
    />
  );
}
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `columns` | `KanbanColumn[]` | — | `{ id, title, cards, locked? }`. A `locked` column refuses drops, but its cards can leave. |
| `onMove` | `(move: KanbanMove) => void` | — | Called once per committed move. |
| `renderCard` | `(card: KanbanCard, column: KanbanColumn) => ReactNode` | `card.content` | Draws a card. |
| `emptyLabel` | `ReactNode` | `tempest.kanban.empty` ("No cards") | Text of an empty column. |
| `cardRoleDescription` | `string` | `tempest.kanban.card` | Read as each card's hint. |
| `label` | `string` | `tempest.kanban.label` ("Board") | Accessible name of the board. |
| `disabled` | `boolean` | `false` | Blocks every move. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels (including the `tempest.kanban.move*` actions). |
| `style` | `StyleProp<ViewStyle>` | — | Style of the horizontal `ScrollView`. |

`KanbanCard` is `{ id, content }` and `KanbanMove` is
`{ cardId, fromColumn, toColumn, toIndex }`.

### `applyKanbanMove`

`applyKanbanMove(columns, move)` returns **new** arrays with the card in place.
`toIndex` is read from the board as it was before the move and the card is removed
before inserting, which lands it where the user aimed in both directions. If the card or
the source column does not exist, it returns `columns` unchanged.

!!! warning "Dragging needs `GestureHandlerRootView`"
    The long press uses `react-native-gesture-handler`. `TempestProvider` already wraps
    the app in a `GestureHandlerRootView`; if you mount the board outside it (in a test
    or an app without the provider), wrap the root yourself. The accessibility actions
    work even without dragging.

!!! info "Web difference"
    `cardRoleDescription` becomes each card's accessibility hint (React Native has no
    role description); `locale` is a native addition (see
    [i18n](../modules/i18n.md#how-sdk-components-pick-their-language)).
    Unlike the web keyboard path, the actions can move a card into an empty column.

## `Transfer`

Two panes and move controls: pick a subset out of a catalogue (a user's roles, a
report's columns). It is controlled only by the ids on the target side; the panes are
derived from `items` on every render.

```tsx
import { useState } from 'react';
import { Transfer, type TransferItem } from 'tempest-react-native-sdk/ui';

const ROLES: TransferItem[] = [
  { id: 'admin', label: 'Administrator' },
  { id: 'editor', label: 'Editor' },
  { id: 'reader', label: 'Reader', disabled: true },
  { id: 'billing', label: 'Billing', searchText: 'billing invoices' },
];

export function RolesScreen() {
  const [selected, setSelected] = useState<string[]>(['reader']);

  return (
    <Transfer
      items={ROLES}
      value={selected}
      onChange={setSelected}
      sourceTitle="Available roles"
      targetTitle="User roles"
      height={200}
      locale="en"
    />
  );
}
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `items` | `readonly TransferItem[]` | — | The whole catalogue. |
| `value` | `readonly string[]` | — | Ids on the target side (controlled). |
| `onChange` | `(value: string[]) => void` | — | Next value, always in catalogue order. |
| `sourceTitle` | `ReactNode` | `tempest.transfer.sourceTitle` (`"Disponíveis"`) | Heading of the source pane. |
| `targetTitle` | `ReactNode` | `tempest.transfer.targetTitle` (`"Selecionados"`) | Heading of the target pane. |
| `searchable` | `boolean` | `true` past 8 items | Search box above each pane. |
| `renderItem` | `(item: TransferItem, side: TransferSide) => ReactNode` | `item.label` | Row body. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the labels (`tempest.transfer.*`). See [i18n](../modules/i18n.md#how-sdk-components-pick-their-language). |
| `height` | `number` | `256` | Height of each pane's scroll area, in dp. |
| `disabled` | `boolean` | `false` | Blocks every move. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

`TransferItem`: `id`, `label`, `searchText?` (what the search matches; falls back to
`label` when it is a string), `disabled?` (a row that cannot move) and `data?` (anything
you want back in `renderItem`). `TransferSide` is `'source' | 'target'`.

!!! info "Web difference"
    The panes are **stacked** (source above target), because two side-by-side lists do
    not fit a phone; that is why the arrows point down and up. A long press moves one
    row (the web double-click). Moves are announced through a live region on Android and
    web and through `announceForAccessibility` on iOS.

## `Scheduler`

Agenda: events placed on a time grid across consecutive days. Overlapping events share
columns, and an event crossing midnight shows on both days. Times are read in the
device's local time.

```tsx
import { type Href, router } from 'expo-router';
import { Scheduler, type SchedulerEvent } from 'tempest-react-native-sdk/ui';

const today = new Date();
const at = (hour: number, minute = 0) =>
  new Date(today.getFullYear(), today.getMonth(), today.getDate(), hour, minute);

const BOOKINGS: SchedulerEvent[] = [
  { id: 'r1', title: 'Haircut', start: at(9), end: at(10) },
  { id: 'r2', title: 'Beard trim', start: at(9, 30), end: at(10, 15) },
  { id: 'r3', title: 'Local holiday', start: at(0), end: at(23, 59), allDay: true },
];

export function AgendaScreen() {
  return (
    <Scheduler
      events={BOOKINGS}
      days={3}
      startHour={7}
      endHour={21}
      locale="en-US"
      onEventClick={(event) => router.push(`/bookings/${event.id}` as Href)}
      onSlotClick={(start) => console.log('New booking at', start)}
    />
  );
}
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `events` | `readonly SchedulerEvent[]` | — | `{ id, title, start, end, allDay?, data? }`. |
| `anchor` | `Date` | today | Any day within the shown range. |
| `days` | `number` | `7` | Consecutive days. `1` = day view, `7` = week. |
| `startHour` | `number` | `8` | First visible hour (`0`–`23`). |
| `endHour` | `number` | `20` | Last visible hour (`1`–`24`). |
| `snapMinutes` | `number` | `30` | What a tap on empty space snaps to. |
| `onEventClick` | `(event: SchedulerEvent) => void` | — | Tap on an event. |
| `onSlotClick` | `(start: Date) => void` | — | Tap on empty space, already snapped. |
| `renderEvent` | `(event: SchedulerEvent) => ReactNode` | start time + title | Event contents. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Locale of the day and hour labels and of `tempest.scheduler.grid` / `.allDay` ("Dia inteiro"). See [i18n](../modules/i18n.md#how-sdk-components-pick-their-language). |
| `showCurrentTime` | `boolean` | `true` | Current-time line. |
| `now` | `Date` | real clock, ticking each minute | Fixed "now" for the indicator (handy in tests). |
| `hourHeight` | `number` | `48` | Height of one hour, in px. |
| `maxHeight` | `number` | `512` | Height cap of the scrolling grid. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

!!! tip "On a phone, show fewer days"
    A full week leaves every column too narrow. `days={1}` or `days={3}` reads better
    on a phone screen.

!!! info "Web difference"
    "Click" is a tap (the `onEventClick`/`onSlotClick` names are kept for parity).
    `hourHeight` and `maxHeight` are native additions. The `DayWindow` and `PlacedEvent`
    types are exported too and describe the internal layout.

## `Carousel`

Horizontal slider showing one slide at a time, with arrows (disabled at the ends unless
`loop`) and dot indicators. On Android and iOS the track is a paging `ScrollView`, so a
swipe also changes the slide.

```tsx
import { useState } from 'react';
import { Carousel, Image } from 'tempest-react-native-sdk/ui';

export function HighlightsCarousel() {
  const [current, setCurrent] = useState(0);

  return (
    <Carousel index={current} onIndexChange={setCurrent} loop locale="en">
      <Image src="https://example.com/banner-1.jpg" alt="Summer sale" style={{ height: 180 }} />
      <Image src="https://example.com/banner-2.jpg" alt="Free shipping" style={{ height: 180 }} />
      <Image src="https://example.com/banner-3.jpg" alt="New arrivals" style={{ height: 180 }} />
    </Carousel>
  );
}
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `children` | `ReactNode[]` | — | The slides, one visible at a time. |
| `loop` | `boolean` | `false` | Wraps around at the ends instead of stopping. |
| `showArrows` | `boolean` | `true` | Previous/next buttons. |
| `showDots` | `boolean` | `true` | Dot indicators. |
| `index` | `number` | — | Active slide (controlled). |
| `defaultIndex` | `number` | `0` | Initial slide (uncontrolled). |
| `onIndexChange` | `(index: number) => void` | — | Called on every slide change. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the `tempest.carousel.*` labels (English for `en`/`en-*`); skips the catalog. Native only. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

!!! info "Web difference"
    The ← → keys only work on web, the only platform where the region takes focus. On a
    phone, TalkBack and VoiceOver reach the arrows and the dots separately.

## Filters

Four pieces close the loop of filtering a collection:

- `FilterBar` — removable chips for the applied filters and an editor to add another.
- `applyFilters` — runs a `Filter[]` over an in-memory list.
- `filtersToSearchParams` / `filtersFromSearchParams` — take the filters to the URL and
  back (deep link).
- `filtersToQueryParams` — encodes the filters for a paginated backend.

And a fifth, independent one: `FilterPanel`, the frame of a fixed filter form.

### `FilterBar` + `applyFilters`

Declare the filterable fields, keep the `Filter[]` in state and apply it to the list.
Filters combine with **AND**.

```tsx
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import {
  applyFilters,
  DataList,
  type Filter,
  FilterBar,
  type FilterField,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

const FIELDS: FilterField[] = [
  {
    name: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'paid', label: 'Paid' },
      { value: 'late', label: 'Late' },
    ],
  },
  { name: 'total', label: 'Total', type: 'number' },
  { name: 'customer', label: 'Customer', type: 'text' },
  { name: 'createdAt', label: 'Created at', type: 'date' },
];

const ORDERS = [
  { id: '1', customer: 'Ada', status: 'paid', total: 120, createdAt: '2026-03-05' },
  { id: '2', customer: 'Alan', status: 'late', total: 310, createdAt: '2026-03-07' },
];

export function OrdersScreen() {
  const [filters, setFilters] = useState<Filter[]>([]);
  const visible = useMemo(() => applyFilters(ORDERS, filters), [filters]);

  return (
    <View style={{ gap: 12 }}>
      <FilterBar
        fields={FIELDS}
        value={filters}
        onChange={setFilters}
        locale="en"
        actions={<ThemedText type="caption">{`${visible.length} of ${ORDERS.length}`}</ThemedText>}
      />
      <DataList
        items={visible}
        keyExtractor={(order) => order.id}
        renderItem={(order) => `${order.customer} · ${order.status} · $${order.total}`}
        empty="No order matches the filters."
      />
    </View>
  );
}
```

`FilterBar` props:

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `fields` | `readonly FilterField[]` | — | Fields people may filter by. |
| `value` | `readonly Filter[]` | — | Applied filters (controlled). |
| `onChange` | `(filters: Filter[]) => void` | — | Next filter set. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the labels (`tempest.filterBar.*`, operators under `tempest.filterBar.operators.*`). See [i18n](../modules/i18n.md#how-sdk-components-pick-their-language). |
| `actions` | `ReactNode` | — | Rendered at the end of the bar (a counter, "save view"). |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

The model types:

| Type | Shape |
| --- | --- |
| `FilterField` | `{ name, label, type, options?, operators?, placeholder? }` |
| `FilterFieldType` | `'text' \| 'number' \| 'date' \| 'select' \| 'boolean'` |
| `Filter` | `{ field, operator, value? }` — `value` is a string, or a list for `between` (pair) and `in` |
| `FilterOperator` | `'eq' \| 'ne' \| 'contains' \| 'gt' \| 'gte' \| 'lt' \| 'lte' \| 'between' \| 'in' \| 'empty' \| 'notEmpty'` |

Operators offered per type (the first one is the default):

| Type | Operators |
| --- | --- |
| `text` | `contains`, `eq`, `ne`, `empty`, `notEmpty` |
| `number` | `eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `between` |
| `date` | `eq`, `gt`, `gte`, `lt`, `lte`, `between` |
| `select` | `eq`, `ne`, `in`, `empty`, `notEmpty` |
| `boolean` | `eq` |

!!! info "How `applyFilters` compares"
    Comparison follows the type of the **row** value: numbers compare as numbers, dates
    compare by **day** (`2026-03-05T13:00:00Z` is `>= 2026-03-05`) and the rest as text
    with numeric ordering (`"item 2"` before `"item 10"`). `eq` is case-sensitive;
    `contains` is not. `empty` matches absent, blank text and empty lists — never `0` or
    `false`. An incomplete filter is skipped, it does not empty the list.

!!! info "Web difference"
    The web `<select>`s become option pills (every choice one tap away), number values
    open the numeric keyboard and dates are typed as `YYYY-MM-DD`. The active-filter
    count is a polite live region.

### Filters in the URL (deep link)

`filtersToSearchParams(filters)` serializes one param per filter
(`field=operator:value`, with `|` between the values of `between`/`in`), and
`filtersFromSearchParams(params, fields)` reads them back, dropping anything that does
not parse or names an unknown field.

Both speak Expo Router's language: `filtersFromSearchParams` takes the object from
`useLocalSearchParams()` directly (a repeated param arrives as an array), and
`filtersToSearchParams(filters, { format: 'object' })` returns an object ready for
`router.setParams`, with a repeated field as an array.

```tsx
import { router, useLocalSearchParams } from 'expo-router';
import {
  type Filter,
  FilterBar,
  type FilterField,
  filtersFromSearchParams,
  filtersToSearchParams,
} from 'tempest-react-native-sdk/ui';

const FIELDS: FilterField[] = [
  { name: 'total', label: 'Total', type: 'number' },
  { name: 'customer', label: 'Customer', type: 'text' },
];

const NO_FILTERS = Object.fromEntries(FIELDS.map((field) => [field.name, undefined]));

export function LinkedOrders() {
  const filters = filtersFromSearchParams(useLocalSearchParams(), FIELDS);

  const apply = (next: Filter[]): void => {
    router.setParams({ ...NO_FILTERS, ...filtersToSearchParams(next, { format: 'object' }) });
  };

  return <FilterBar fields={FIELDS} value={filters} onChange={apply} locale="en" />;
}
```

!!! warning "`router.setParams` merges, it does not replace"
    `setParams` merges the new object into the current params. Without `NO_FILTERS`
    (every field set to `undefined`), a filter the user removed would stay in the route.

| Call | Returns |
| --- | --- |
| `filtersToSearchParams(filters)` | `URLSearchParams` — to build a URL (`?${params.toString()}`), a shared link or a `fetch`. |
| `filtersToSearchParams(filters, { format: 'object' })` | `Record<string, string \| string[]>` — for `router.setParams` or the `params` of an `Href`. |
| `filtersFromSearchParams(params, fields)` | `Filter[]` — `params` is `URLSearchParams` or `FilterRouteParams`. |

`FilterRouteParams` (`Record<string, string | string[] | undefined>`) is the shape of
`useLocalSearchParams()`; `FiltersToSearchParamsOptions` types the second argument
(`format?: 'searchParams' | 'object'`, default `'searchParams'`). Both are exported from
`tempest-react-native-sdk/ui`.

### `filtersToQueryParams` — filtering on the server

When the list is paginated on the server, the page in memory is not the whole result
and `applyFilters` does not help. `filtersToQueryParams` encodes the same `Filter[]` in
the `<column>__<op>` convention that `tempest-fastapi-sdk` reads.

```tsx
import { type Filter, filtersToQueryParams } from 'tempest-react-native-sdk/ui';

export async function fetchOrders(filters: Filter[], page: number): Promise<unknown> {
  const params = filtersToQueryParams(filters);
  params.set('page', String(page));
  const response = await fetch(`https://api.example.com/orders?${params.toString()}`);
  return response.json();
}

export const djangoParams = filtersToQueryParams(
  [{ field: 'company_name', operator: 'eq', value: 'ACME' }],
  { substringColumns: ['company_name'], operatorSuffix: { ne: '__exclude' } },
);
```

| Operator | Param |
| --- | --- |
| `eq` | `field` (or `field__iexact` for the `substringColumns`, default `["name"]`) |
| `ne` | `field__ne` |
| `contains` | `field__icontains` |
| `gt` `gte` `lt` `lte` | `field__gt` … `field__lte` |
| `between` | `field__between` twice, low value first |
| `in` | `field__in` once per value |
| `empty` / `notEmpty` | `field__isnull=true` / `=false` |

`FiltersToQueryParamsOptions` takes `substringColumns` (columns whose `eq` becomes
`__iexact`) and `operatorSuffix` (suffixes that differ from the default dialect).

!!! warning "The backend has to declare every key"
    A `status__ne` that the pagination schema does not declare is dropped by FastAPI
    with no error, and the filter simply does not happen. And `isnull` matches `NULL`
    only: a column that stores `""` does not answer `empty` on the server, while
    `applyFilters` treats blank text as empty.

### `describeFilter` and `operatorsFor`

`describeFilter(filter, fields, locale?, words?)` returns the filter in words — the same
sentence as the chip and the screen-reader announcement. `operatorsFor(field)` lists the
operators a field offers (its `field.operators`, or the type defaults).

```tsx
import { describeFilter, type FilterField, operatorsFor } from 'tempest-react-native-sdk/ui';

const FIELDS: FilterField[] = [
  {
    name: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'paid', label: 'Paid' },
      { value: 'late', label: 'Late' },
    ],
  },
  { name: 'total', label: 'Total', type: 'number' },
];

export const sentence = describeFilter(
  { field: 'status', operator: 'in', value: ['paid', 'late'] },
  FIELDS,
  'en',
);
export const totalOperators = operatorsFor(FIELDS[1]);
```

`sentence` is `"Status is any of Paid, Late"`. For a language other than PT-BR and
English, pass `words: FilterWords` (`{ operators, and }`).

### `FilterPanel`

The frame around a **fixed** set of filters: a card with a title, a grid of the fields
the screen declares and the actions that belong to no field (clear, apply, export). It
holds no state: pair it with `useDraftFilters` from `tempest-react-native-sdk/hooks`,
which keeps the draft apart from the applied value.

```tsx
import { View } from 'react-native';
import { useDraftFilters } from 'tempest-react-native-sdk/hooks';
import { applyFilters, type Filter, FilterPanel, Input, ThemedText } from 'tempest-react-native-sdk/ui';

const ORDERS = [
  { id: '1', customer: 'Ada', status: 'paid', total: 120 },
  { id: '2', customer: 'Alan', status: 'late', total: 310 },
];

export function ReportFilters() {
  const filters = useDraftFilters({ customer: '', minimum: '' });
  const active: Filter[] = [
    { field: 'customer', operator: 'contains', value: filters.applied.customer },
    { field: 'total', operator: 'gte', value: filters.applied.minimum },
  ];
  const visible = applyFilters(ORDERS, active);

  return (
    <View style={{ gap: 12 }}>
      <FilterPanel
        onApply={() => filters.apply()}
        onClear={filters.clear}
        applyDisabled={!filters.isDirty}
        minFieldWidth={160}
        locale="en">
        <Input
          label="Customer"
          value={filters.draft.customer}
          onChangeText={(customer) => filters.set({ customer })}
          onSubmitEditing={() => filters.apply()}
        />
        <Input
          label="Minimum total"
          keyboardType="numeric"
          value={filters.draft.minimum}
          onChangeText={(minimum) => filters.set({ minimum })}
          onSubmitEditing={() => filters.apply()}
        />
      </FilterPanel>
      <ThemedText type="caption">{`${visible.length} orders`}</ThemedText>
    </View>
  );
}
```

Note that a filter with an empty value (`customer: ''`) is incomplete and
`applyFilters` skips it — the blank field does not empty the list.

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | The filter controls, one grid cell each. |
| `title` | `ReactNode` | `tempest.filterPanel.title` (`"Filtros"` / `"Filters"`) | Heading. A string renders as a heading; a node renders as given. |
| `actions` | `ReactNode` | — | Header actions that are not fields ("Export CSV"). |
| `onClear` | `() => void` | — | Returns to the initial filters. The button shows only when set. |
| `onApply` | `() => void` | — | Publishes the draft. The button shows only when set. |
| `applyDisabled` | `boolean` | `false` | Disables apply — pass `!isDirty`. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the default title and buttons (`tempest.filterPanel.*`). See [i18n](../modules/i18n.md#how-sdk-components-pick-their-language). |
| `labels` | `Partial<FilterPanelLabels>` | — | Overrides `title`, `clear` or `apply`; wins over the catalog. |
| `minFieldWidth` | `number` | `192` | Narrowest a field may get before the grid drops a column, in dp. |
| `columns` | `number` | — | Fixed column count. Replaces `minFieldWidth`. |
| `style` | `StyleProp<ViewStyle>` | — | Card style. |

!!! warning "Enter does not apply by itself"
    There is no `<form>` on native, so "Enter" in a field submits nothing. Wire each
    `Input`'s `onSubmitEditing` to the same `apply`, as in the example.

!!! info "Web difference"
    The column count follows the **panel's** width (measured with `onLayout`), not the
    window's, so the same panel fits a phone, a tablet and a side sheet. `columns` is a
    fixed number, not a `ResponsiveValue`. On web the card is a `role="search"`
    landmark; on Android and iOS `search` would mean "a search text field", so there
    the card only carries the label.

## Recap

- `DataList` replaces `Table`/`DataTable` on a phone: each row is an item, with
  `renderExpanded` for details and `formatCell` to format numbers.
- `VirtualList` is for thousands of fixed-height rows; give it a numeric `height` when
  it sits inside another scroller.
- `ListTile` + `ListSection` build settings screens; `Accordion`, `DescriptionList`,
  `Timeline` and `TreeView` cover sections, records, events and hierarchies.
- `BarList`, `Sparkline` and `Masonry` show distributions, trends and galleries;
  `Markdown` and `CodeBlock` show rich text with vetted links.
- `Kanban` and `Transfer` never change the data by themselves: you apply the move
  (`applyKanbanMove`) or the new `value`.
- `FilterBar` produces `Filter[]`; `applyFilters` filters in memory,
  `filtersToQueryParams` filters on the server and `filtersTo/FromSearchParams` carry it
  all to the URL. `FilterPanel` + `useDraftFilters` handle fixed filter forms.

To load the collection from an API, continue with
[Data with /http and /query](../tutorial/data.md).
