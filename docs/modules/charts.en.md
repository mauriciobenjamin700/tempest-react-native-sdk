# Charts (`/charts`)

Charts turn numbers into shape: a rising trend, a dominant slice, an axis where one series
crosses another. The SDK ships five themed components — `AreaChart`, `BarChart`,
`LineChart`, `PieChart` and `RadarChart` — that take **plain tabular data** (an array of
objects) and handle axes, grid, legend, tooltip and colors for you.

You don't assemble axes or tooltips by hand: pass `data`, say which key is the axis
(`index`) and which keys become series (`categories`), and the component does the rest.

```tsx
import { AreaChart, BarChart, LineChart, PieChart, RadarChart } from 'tempest-react-native-sdk/charts';
```

## Installation

Charts are drawn with `react-native-svg`, a **required** peer dependency of the SDK (there
is no `recharts` on native). If your app doesn't have it yet:

```bash
npx expo install react-native-svg
```

!!! info "Difference from web"
    In `tempest-react-sdk` the charts wrap `recharts` (an optional, heavy peer). On native
    they are plain SVG drawn by the SDK itself, with **the same prop names and the same
    defaults**. What changes:

    - `className` becomes `style`;
    - the tooltip opens on **tap** on a category (touch screens have no hover) and closes on
      a second tap;
    - `yAxisWidth="auto"` **estimates** the width from the label length, because React
      Native cannot measure text synchronously;
    - there is no mount animation.

!!! warning "`BarList` and `Sparkline` don't exist on native yet"
    The web has `BarList` and `Sparkline` in its root entry. On native both are **pending**
    (see [parity](../parity.md)). Until then, use a `BarChart` with `showGrid={false}` for a
    ranking and a small `LineChart` (`height={48}`, `showLegend={false}`,
    `showGrid={false}`, `showTooltip={false}`) for an inline trend.

## The data shape: `ChartData`

Every chart takes `ChartData`, a `Record<string, string | number>[]`: each row maps a key to
a label (string) or a value (number). A missing or non-numeric cell counts as "no value" —
the line breaks there and the tooltip shows `—`. Numeric strings such as `"12"` are
accepted, because JSON APIs sometimes send numbers that way.

## The cartesian family: Area, Bar, Line

`AreaChart`, `BarChart` and `LineChart` share **the same** props. Learn one and you know all
three — only the component name changes.

- `data` — your rows.
- `index` — the key that becomes the **X axis** (months, days, names…).
- `categories` — the keys that become **series** (one area, bar or line each).

### BarChart

```tsx
import { BarChart } from 'tempest-react-native-sdk/charts';

const revenue = [
  { month: 'Jan', income: 12000, cost: 8000 },
  { month: 'Feb', income: 15000, cost: 9000 },
  { month: 'Mar', income: 18000, cost: 9500 },
  { month: 'Apr', income: 21000, cost: 11000 },
];

export function MonthlyRevenue() {
  return (
    <BarChart
      data={revenue}
      index="month"
      categories={['income', 'cost']}
      labels={{ income: 'Income', cost: 'Cost' }}
      valueFormatter={(v) => `$ ${v.toLocaleString('en-US')}`}
      height={320}
    />
  );
}
```

Two series grouped side by side per month. `valueFormatter` formats numbers in the tooltip
**and** on the Y axis; `labels` changes the name shown in the legend and the tooltip without
touching the data key.

### LineChart

Same data shape, same `index` and `categories` — only the component changes:

```tsx
import { LineChart } from 'tempest-react-native-sdk/charts';

const visits = [
  { day: 'Mon', organic: 320, paid: 120 },
  { day: 'Tue', organic: 410, paid: 150 },
  { day: 'Wed', organic: 380, paid: 90 },
  { day: 'Thu', organic: 520, paid: 200 },
  { day: 'Fri', organic: 610, paid: 240 },
];

export function WeeklyVisits() {
  return <LineChart data={visits} index="day" categories={['organic', 'paid']} />;
}
```

Each series is a monotone curve (recharts' `type="monotone"`): smooth, yet it never
overshoots a point. A missing value **breaks** the line, as recharts does without
`connectNulls`.

!!! warning "`stack` on `LineChart` is deprecated"
    `LineChartProps` still accepts `stack` for backwards compatibility within 0.x, but the
    prop is `@deprecated`: on the web, recharts' `Line` does not stack. Use `AreaChart` or
    `BarChart` for stacked series.

### AreaChart (with `stack`)

```tsx
import { AreaChart } from 'tempest-react-native-sdk/charts';

const visits = [
  { day: 'Mon', organic: 320, paid: 120 },
  { day: 'Tue', organic: 410, paid: 150 },
  { day: 'Wed', organic: 380, paid: 90 },
];

export function StackedVisits() {
  return <AreaChart data={visits} index="day" categories={['organic', 'paid']} stack />;
}
```

Each area is filled at 30% opacity; with `stack` each one sits on top of the previous one
and the top edge shows the total.

### Cartesian props reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `ChartData` | — | Rows to plot. |
| `index` | `string` | — | Row key used for the X axis. |
| `categories` | `string[]` | — | Keys to plot, one series each. |
| `colors` | `string[]` | `DEFAULT_CHART_COLORS` | Series colors, cycled. |
| `labels` | `Record<string, string>` | — | Display name per series (legend and tooltip). |
| `height` | `number` | `300` | Height in pixels. |
| `width` | `number` | parent width | Fixed width; omitted, the chart fills its parent. |
| `stack` | `boolean` | `false` | Stack the series (Area and Bar). |
| `showLegend` | `boolean` | `true` | Render the legend. |
| `showGrid` | `boolean` | `true` | Render the grid lines. |
| `showTooltip` | `boolean` | `true` | Show the values of the tapped category. |
| `valueFormatter` | `(value: number) => string` | `String` | Format values in the tooltip and on the Y axis. |
| `yAxisWidth` | `number \| 'auto'` | `'auto'` | Y axis width; `'auto'` estimates from the widest label. |
| `yAxisFormatter` | `(value: number) => string` | `valueFormatter` | Format the Y axis ticks only. |
| `xAxisFormatter` | `(value: string \| number) => string` | `String` | Format the X axis ticks from the raw `index` value. |
| `tooltipLabelFormatter` | `(value: string \| number) => string` | `xAxisFormatter` | Format the tooltip header. |
| `referenceLines` | `ChartReferenceLine[]` | — | Horizontal reference lines. |
| `seriesStyle` | `Record<string, ChartSeriesStyle>` | — | Stroke per series (Area and Line only). |
| `loading` | `boolean` | `false` | Render a skeleton of the same size. |
| `emptyState` | `ReactNode` | default `EmptyState` | What to render when `data` is empty. |
| `style` | `StyleProp<ViewStyle>` | — | Wrapper style (replaces the web `className`). |

`BarChart` takes all of them except `seriesStyle` (bars have no stroke).

### Time series: X axis, reference line and per-series style

For time series, keep the **numeric timestamp** in `data` and format only on display.
`xAxisFormatter` and `tooltipLabelFormatter` receive the raw `index` value:

```tsx
import { LineChart, type ChartData } from 'tempest-react-native-sdk/charts';

const DAY_MS = 86_400_000;
const latency: ChartData = [0, 1, 2, 3, 4, 5, 6].map((i) => ({
  day: Date.UTC(2026, 11, 14) + i * DAY_MS,
  p50: 120 + i * 4,
  p95: 310 - i * 6,
}));

const shortDay = new Intl.DateTimeFormat('en-US', { day: '2-digit', month: '2-digit' });
const longDay = new Intl.DateTimeFormat('en-US', { dateStyle: 'full' });

export function WeeklyLatency() {
  return (
    <LineChart
      data={latency}
      index="day"
      categories={['p50', 'p95']}
      xAxisFormatter={(v) => shortDay.format(Number(v))}
      tooltipLabelFormatter={(v) => longDay.format(Number(v))}
      referenceLines={[{ y: 300, label: 'SLO 300 ms', color: '#dc2626' }]}
      seriesStyle={{ p95: { dashed: true, strokeWidth: 1.5 } }}
      valueFormatter={(v) => `${v} ms`}
      yAxisFormatter={(v) => `${v}`}
      yAxisWidth={48}
    />
  );
}
```

`ChartReferenceLine`:

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `y` | `number` | — | Position on the value axis. The domain grows to include it. |
| `label` | `string` | — | Text drawn at the right end, above the line. |
| `color` | `string` | axis color | Literal line color. |
| `dashed` | `boolean` | `true` | Draw the line dashed. |

`ChartSeriesStyle`:

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `dashed` | `boolean` | `false` | Dashed stroke; the legend swatch follows. |
| `strokeWidth` | `number` | `2` | Stroke width in pixels. |

!!! tip "Create the `Intl.DateTimeFormat` outside the component"
    A formatter built on every render is expensive in a list of charts. Declare it at module
    level, as in the example.

## Loading and empty

Every chart takes `loading` and `emptyState`:

```tsx
import { Text } from 'react-native';

import { AreaChart, type ChartData } from 'tempest-react-native-sdk/charts';

export function RevenueWithStates({ data, loading }: { data: ChartData; loading: boolean }) {
  return (
    <AreaChart
      data={data}
      index="month"
      categories={['income']}
      loading={loading}
      emptyState={<Text>No sales in this period.</Text>}
    />
  );
}
```

- `loading` draws a skeleton at the same `height` (and `width`, when fixed), so the layout
  doesn't jump when data arrives. It **wins** over `emptyState`.
- Without `emptyState`, empty `data` renders the SDK `EmptyState` titled with the translated
  `tempest.charts.empty`.

## PieChart

`PieChart` has its own props: one slice per row, with `category` (the value key) and `index`
(the name key).

```tsx
import { PieChart } from 'tempest-react-native-sdk/charts';

const plans = [
  { plan: 'Free', users: 1200 },
  { plan: 'Pro', users: 430 },
  { plan: 'Enterprise', users: 85 },
];

export function UsersByPlan() {
  return (
    <PieChart
      data={plans}
      index="plan"
      category="users"
      donut
      valueFormatter={(v) => `${v} users`}
    />
  );
}
```

Slices start at 12 o'clock and go clockwise. The outer radius is 80% of the available
half-size; with `donut`, the inner radius is 60% of that (the web's `outerRadius="80%"` and
`innerRadius="60%"`). Rows with a zero or negative value draw no slice but keep their legend
color.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `ChartData` | — | Rows, one slice each. |
| `category` | `string` | — | Key of the numeric slice value. |
| `index` | `string` | — | Key of the slice name. |
| `colors` | `string[]` | `DEFAULT_CHART_COLORS` | Slice colors, cycled. |
| `height` | `number` | `300` | Height in pixels. |
| `width` | `number` | parent width | Fixed width. |
| `donut` | `boolean` | `false` | Draw a ring instead of a full pie. |
| `showLegend` | `boolean` | `true` | Render the legend. |
| `showTooltip` | `boolean` | `true` | Show the value of the tapped slice. |
| `valueFormatter` | `(value: number) => string` | `String` | Format the value in the tooltip. |
| `loading` | `boolean` | `false` | Skeleton of the same size. |
| `emptyState` | `ReactNode` | default `EmptyState` | Content when `data` is empty. |
| `style` | `StyleProp<ViewStyle>` | — | Wrapper style. |

!!! info "Accessibility"
    The pie SVG has `accessibilityRole="image"` with a label that reads every slice and its
    value, and every legend entry is an accessible button that opens the tooltip. On web
    (through react-native-web) a slice reacts to a click; on Android and iOS, tap the slice
    or the legend entry.

## RadarChart

Compares several series across several axes at once — a skills profile, a vendor review. It
takes the cartesian props: each row of `data` is an **angular axis** (labelled by `index`)
and each entry of `categories` is a polygon.

```tsx
import { RadarChart } from 'tempest-react-native-sdk/charts';

const skills = [
  { axis: 'Front-end', ana: 9, bruno: 6 },
  { axis: 'Back-end', ana: 6, bruno: 9 },
  { axis: 'Mobile', ana: 8, bruno: 5 },
  { axis: 'DevOps', ana: 4, bruno: 8 },
  { axis: 'Data', ana: 7, bruno: 7 },
];

export function TeamProfile() {
  return (
    <RadarChart
      data={skills}
      index="axis"
      categories={['ana', 'bruno']}
      labels={{ ana: 'Ana', bruno: 'Bruno' }}
      height={320}
    />
  );
}
```

`RadarChart` uses `data`, `index`, `categories`, `colors`, `height`, `width`,
`showLegend`, `showGrid`, `showTooltip`, `valueFormatter`, `labels`, `loading`,
`emptyState` and `style`. The cartesian axis props (`stack`, `yAxisWidth`,
`xAxisFormatter`, `referenceLines`…) are accepted by the type but ignored. The tooltip opens
by tapping a vertex.

## Colors and theme

Without `colors`, series use `DEFAULT_CHART_COLORS` — six clearly distinct colors (blue,
green, amber, violet, pink, cyan), the same values as the web. Grid and axes follow the
active theme (`border` and `textMuted`), so the chart follows light/dark with no extra work.

To use your brand color, read it from the theme:

```tsx
import { useTheme } from 'tempest-react-native-sdk';
import { BarChart } from 'tempest-react-native-sdk/charts';

const revenue = [
  { month: 'Jan', income: 12000, cost: 8000 },
  { month: 'Feb', income: 15000, cost: 9000 },
];

export function BrandColors() {
  const theme = useTheme();
  return (
    <BarChart
      data={revenue}
      index="month"
      categories={['income', 'cost']}
      colors={[theme.colors.primary, '#94a3b8']}
    />
  );
}
```

### Color hooks

When building a legend or a custom chart, use the same hooks the components use:

| Symbol | Returns | Description |
| --- | --- | --- |
| `DEFAULT_CHART_COLORS` | `string[]` | The default six-color palette. |
| `useChartColors(explicit?)` | `string[]` | `explicit` when non-empty; otherwise `DEFAULT_CHART_COLORS`. |
| `useChartChrome()` | `ChartChrome` | `{ grid, axis }` read from the active theme. |

```tsx
import { Text, View } from 'react-native';

import { DEFAULT_CHART_COLORS, useChartChrome, useChartColors } from 'tempest-react-native-sdk/charts';

export function ManualLegend({ colors }: { colors?: string[] }) {
  const palette = useChartColors(colors);
  const chrome = useChartChrome();
  return (
    <View style={{ flexDirection: 'row', gap: 8, borderColor: chrome.grid, borderWidth: 1 }}>
      {palette.map((color) => (
        <View key={color} style={{ width: 12, height: 12, backgroundColor: color }} />
      ))}
      <Text style={{ color: chrome.axis }}>{DEFAULT_CHART_COLORS.length} colors</Text>
    </View>
  );
}
```

!!! info "Difference from web"
    On the web `useChartColors` takes an `element` to resolve scoped CSS tokens
    (`--tempest-chart-*`). React Native has no CSS variables: the hook only accepts the
    explicit list, and an empty list falls back to the default palette (cycling over zero
    colors would paint nothing).

## Continuous scales: magnitude and polarity

When color **encodes a value** — a heatmap, a choropleth, a tier — use the scales. Each
returns a `value → hex color` function.

### `sequentialScale` — magnitude

```tsx
import { View } from 'react-native';

import { useTheme } from 'tempest-react-native-sdk';
import { sequentialScale } from 'tempest-react-native-sdk/charts';

const occupancy = [
  { room: 'A', mon: 12, tue: 48, wed: 95 },
  { room: 'B', mon: 3, tue: 60, wed: 77 },
];

export function OccupancyMap() {
  const theme = useTheme();
  const color = sequentialScale({ min: 0, max: 100, theme });
  return (
    <View style={{ gap: 4 }}>
      {occupancy.map((row) => (
        <View key={row.room} style={{ flexDirection: 'row', gap: 4 }}>
          {[row.mon, row.tue, row.wed].map((value, i) => (
            <View key={i} style={{ width: 40, height: 40, backgroundColor: color(value) }} />
          ))}
        </View>
      ))}
    </View>
  );
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `min` | `number` | — | Lowest value in the data. |
| `max` | `number` | — | Highest value in the data. |
| `ordinal` | `boolean` | `false` | Skip the steps that fade into the surface; use for tiers and funnel stages. |
| `theme` | `AppTheme \| 'light' \| 'dark'` | `'light'` | Theme (or mode) whose ramp is used. |

The ramp has `SEQUENTIAL_STEP_COUNT` (7) steps. With `ordinal`, it starts at
`ORDINAL_START_STEP` (3), the first step that clears 2:1 against the surface. A reversed
domain is tolerated; an empty domain (`min === max`) maps to the middle step; a non-finite
value maps to the first.

### `divergingScale` — polarity

For values that move away from a neutral center (variance against target, balance):

```tsx
import { Text, View } from 'react-native';

import { useTheme } from 'tempest-react-native-sdk';
import { divergingScale, scaleSteps, sequentialScale } from 'tempest-react-native-sdk/charts';

export function VarianceAgainstTarget() {
  const theme = useTheme();
  const color = divergingScale({ min: -30, max: 80, center: 0, theme });
  const tiers = sequentialScale({ min: 1, max: 4, ordinal: true, theme: 'dark' });
  const legend = scaleSteps('diverging', theme);
  return (
    <View style={{ flexDirection: 'row' }}>
      {[-30, -5, 0, 20, 80].map((v) => (
        <View key={v} style={{ flex: 1, height: 24, backgroundColor: color(v) }} />
      ))}
      <View style={{ width: 12, height: 12, backgroundColor: tiers(2) }} />
      <Text>{legend.length}</Text>
    </View>
  );
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `min` | `number` | — | Lowest value in the data. |
| `max` | `number` | — | Highest value in the data. |
| `center` | `number` | `0` | The value that means "no deviation". |
| `theme` | `AppTheme \| 'light' \| 'dark'` | `'light'` | Theme (or mode) whose ramp is used. |

The ramp has `DIVERGING_STEP_COUNT` (9) steps, neutral in the middle. Each arm is scaled
against its **own** distance from the center: on a `-30…80` domain, `-30` gets the
strongest blue even though it is smaller in magnitude than `80`.

### `scaleSteps` and the palettes

`scaleSteps(kind, theme?)` returns every step in order (lightest/coolest first), for drawing
a legend. The raw ramps live in `SEQUENTIAL_SCALE_PALETTES` and `DIVERGING_SCALE_PALETTES`,
keyed by `'light'` and `'dark'`.

!!! warning "Pass `theme`"
    Without `theme`, the scales use the **light** ramp. In dark mode that leaves the low
    steps nearly invisible against the background. Always pass `useTheme()` (or the mode).

!!! info "Difference from web"
    On the web the scales return `var(--tempest-chart-sequential-N)`. React Native has no
    CSS variables, so here they return the **resolved hex** from the theme's ramp — which is
    why they take `theme`.

## Responsive by default, fixed when needed

Without `width`, the chart measures its parent (`onLayout`) and fills its width; only
`height` is fixed (300 by default). Pass `width` when the chart needs an exact size —
inside a horizontal `ScrollView`, for instance, where "the parent's width" is undefined.

## Recap

- Import from `tempest-react-native-sdk/charts`; everything is drawn with
  `react-native-svg`.
- `AreaChart`, `BarChart` and `LineChart` share `data`/`index`/`categories` and the same
  props; `PieChart` uses `category` + `index`; `RadarChart` uses the cartesian props minus
  the axes.
- `xAxisFormatter`, `tooltipLabelFormatter`, `referenceLines` and `seriesStyle` cover time
  series; `loading` and `emptyState` cover the states.
- The tooltip opens on tap; `yAxisWidth="auto"` estimates; no mount animation.
- `sequentialScale`/`divergingScale`/`scaleSteps` return theme hex — pass `theme`.
- `stack` on `LineChart` is deprecated; `BarList` and `Sparkline` don't exist on native
  yet.
