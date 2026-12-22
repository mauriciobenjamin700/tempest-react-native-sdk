# Performance (`/perf`)

How much did running that model cost on the user's device? How long did checkout take, step
by step, and how much of it was a frozen UI? `/perf` answers with two instruments and a
formatter:

- **`createInferenceProfiler`** — times a pipeline (load model, preprocess, infer) and
  assembles a report with timings, device profile and model sizes.
- **`createPerfMonitor`** — a session monitor: measures interactions step by step, with
  their JS-thread cost, and exposes a snapshot for a dev panel or for telemetry.
- **`formatDurationMs`** — turns milliseconds into readable text, with a locale.

```tsx
import { createInferenceProfiler, createPerfMonitor, formatDurationMs } from 'tempest-react-native-sdk/perf';
```

## Installation

Nothing is required. `expo-device` is an **optional peer**: with it, `deviceMemoryGb`
reports the device's total RAM on Android and iOS; without it, the field stays `null`.

```bash
npx expo install expo-device
```

!!! info "Nothing is made up"
    Every number the platform doesn't expose comes back as `null`, never as a guess or a
    zero. A dashboard can render `—` and an aggregate can skip the sample instead of
    averaging in a fabricated zero.

## Timing a pipeline — `createInferenceProfiler`

Create one profiler per run, wrap each step in `stage` and ask for the report at the end:

```tsx
import { createInferenceProfiler, type InferenceReport } from 'tempest-react-native-sdk/perf';

type Detector = { predict: (uri: string) => Promise<{ speed: { inference: number } }[]> };
declare function loadDetector(): Promise<Detector>;

export async function detectWithProfile(uri: string): Promise<InferenceReport> {
  const profiler = createInferenceProfiler();
  const detector = await profiler.stage('load-model', () => loadDetector());
  const results = await profiler.stage('detect', () => detector.predict(uri));
  profiler.mark('forward-pass', results[0]?.speed.inference ?? 0);
  const pairs = profiler.stageSync('post-process', () => results.length * 2);
  void pairs;
  return profiler.report();
}
```

| Method | Description |
| --- | --- |
| `stage(name, run)` | Runs an async step, records its duration and returns what `run` resolved to. The duration is recorded even if `run` rejects. |
| `stageSync(name, run)` | The same, for a synchronous step. |
| `mark(name, durationMs)` | Records a duration measured elsewhere — the `speed` of a `/vision` prediction, for instance. Repeated names **accumulate**. |
| `report(options?)` | Assembles the `InferenceReport` from everything recorded so far. |

The `InferenceReport`:

| Field | Type | Description |
| --- | --- | --- |
| `timings` | `Record<string, number>` | Milliseconds per step, in first-recorded order. |
| `totalMs` | `number` | From `createInferenceProfiler()` to `report()`. |
| `device` | `DeviceProfile` | Device profile (see below). |
| `models` | `ProfiledModelSize[]` | Size of each model requested in `options.models`. |
| `measuredAt` | `number` | Epoch ms at which the report was assembled. |

!!! warning "Concurrent steps don't partition the total"
    Each step is timed **independently**. Two steps running at the same time are each
    charged their full wall-clock span — so the sum of `timings` can exceed `totalMs`. When
    rendering the breakdown, don't draw steps as slices of a total.

!!! info "Difference from web: model sizes"
    `report({ models })` measures each model in the browser's **Cache Storage**
    (`cachedResponseBytes(cacheName, url)`). Android and iOS have no Cache Storage, so there
    `bytes` is always `null`. On native, report the size you already know (for example, the
    downloaded file's) outside the report.

## The device profile — `readDeviceProfile`

```tsx
import { Text } from 'react-native';

import { readDeviceProfile } from 'tempest-react-native-sdk/perf';

export function DeviceProfileLine() {
  const device = readDeviceProfile();
  return (
    <Text>
      RAM: {device.deviceMemoryGb ?? '—'} GB · cores: {device.hardwareConcurrency ?? '—'}
    </Text>
  );
}
```

| Field | Android / iOS | Web |
| --- | --- | --- |
| `deviceMemoryGb` | Total RAM from `expo-device` (`Device.totalMemory`), in GiB with one decimal; `null` without the module | `navigator.deviceMemory` (Chromium only, bucketed) |
| `hardwareConcurrency` | always `null` | `navigator.hardwareConcurrency` |
| `jsHeapUsedMb` | always `null` | `performance.memory` (Chromium only) |

## Displaying durations — `formatDurationMs`

```tsx
import { formatDurationMs } from 'tempest-react-native-sdk/perf';

export function durations(): string[] {
  return [
    formatDurationMs(0.04), // "<1 ms"
    formatDurationMs(142.6), // "143 ms"
    formatDurationMs(4321), // "4.32 s"
    formatDurationMs(4321, { locale: 'pt-BR' }), // "4,32 s"
    formatDurationMs(180_000, { maxUnit: 'min' }), // "3 min"
    formatDurationMs(5_400_000, { maxUnit: 'h', locale: 'pt-BR' }), // "1,5 h"
    formatDurationMs(4321, { decimals: 1 }), // "4.3 s"
    formatDurationMs(null, { fallback: 'n/a' }), // "n/a"
  ];
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `locale` | `string` | `'en'` | BCP 47 locale of the decimal separator. Use `'pt-BR'` for `"4,32 s"`. |
| `maxUnit` | `'s' \| 'min' \| 'h'` | `'s'` | Largest unit allowed. With the default, three minutes read `"180.00 s"`. |
| `decimals` | `number` | 2 for seconds; up to 1 for min/h | Fixed fraction digits for units above ms. |
| `fallback` | `string` | `'—'` | Text for an absent, non-finite or negative value. |

Below 1 ms the result is `"<1 ms"` (not `"0 ms"`, which would read as "not measured"). The
unit switches on the **printed** value: `999.6` rounds to `1000` and prints `"1.00 s"`, not
`"1000 ms"`.

!!! tip "Pass `locale` in a localized app"
    The `'en'` default exists for compatibility with the option-less version. In an app
    shown in another language, pass the locale on every call — or wrap the function in an
    app helper.

## Interaction monitor — `createPerfMonitor`

### 1. Create a monitor, once

Create the monitor **at app start, outside React**. Observers only see what happens after
they exist, and a monitor recreated on every render loses its history.

```tsx
import { createPerfMonitor, perfReportToEvent } from 'tempest-react-native-sdk/perf';

declare const telemetry: { track: (event: { name: string; properties?: Record<string, unknown> }) => void };

export const perf = createPerfMonitor({
  sampleRate: __DEV__ ? 1 : 0.1,
  historySize: 20,
  onReport: (report) => telemetry.track(perfReportToEvent(report)),
});
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `onReport` | `(report: InteractionReport) => void` | — | Receives every report that wins the `sampleRate` draw. |
| `sampleRate` | `number` | `1` | Share (`0…1`) of reports handed to `onReport`. Lower it in production. |
| `devtools` | `boolean` | `true` | Writes each step as a `performance.measure()` on a "Tempest" track of the Performance panel; silently skipped when the runtime has no User Timing. |
| `historySize` | `number` | `20` | How many reports and gestures the snapshot keeps. |
| `pressureIntervalMs` | `number` | `1000` | Compute Pressure sampling period (web only). |

### 2. Measure an interaction, step by step

```tsx
import { createPerfMonitor } from 'tempest-react-native-sdk/perf';

const perf = createPerfMonitor();

export async function checkout(): Promise<void> {
  const trace = perf.trace('checkout');
  await trace.span('validate', async () => true);
  await trace.span('pay', async (step) => {
    await step.span('tokenize', async () => 'tok');
    await step.span('charge', async () => 'ok');
  });
  trace.mark('server', 84);
  const report = await trace.end();
  console.log(report.totalMs, report.spans, report.cpu.longFrameMs);
}
```

- `trace(name)` opens an interaction; `end()` closes it and returns the `InteractionReport`
  (calling it twice returns the same report).
- `span(name, run)` / `spanSync(name, run)` time a step; `run` receives a scope for nested
  steps, which become paths like `pay/charge`. The name must not contain `/`.
- `mark(name, durationMs)` records a step measured elsewhere (a server's `Server-Timing`, a
  prediction's `speed`), ending now.

Each `TraceSpan` carries `name`, `path`, `depth`, `startMs`, `durationMs`, `longFrameMs` and
`failed`. The report also carries `cpu` (`longFrameMs`, `longFrames`, `peakPressure`),
`battery`, `input`, `device` and `failed`.

### 3. What is measured on each platform

| Measure | Android / iOS | Web |
| --- | --- | --- |
| Time per step | exact (`performance.now()`) | exact |
| Long frames (≥ 50 ms) | `requestAnimationFrame` gap sampler on the JS thread (`support.longFrames === 'animation-frame'`) | Long Animation Frames or Long Tasks |
| CPU pressure | `null` | Compute Pressure (Chromium) |
| Input latency | `null` | Event Timing |
| Battery | `null` | Battery Status API (Chromium) |

!!! info "Difference from web"
    Android and iOS have no PerformanceObserver, Battery Status or Compute Pressure. The CPU
    cost comes from gaps of 50 ms or more between two frames on the JS thread; gaps that
    span the app being in the background are discarded. Work on the native UI thread or in
    worklets is not part of this measure.

### 4. In development: a panel with `usePerfMonitor`

The web ships a ready `<PerfHud>`; on native it **does not apply** (see
[parity](../parity.md)). Build your own panel with `usePerfMonitor`, which subscribes to the
monitor and re-renders on every change:

```tsx
import { Text, View } from 'react-native';

import { createPerfMonitor, formatDurationMs, usePerfMonitor } from 'tempest-react-native-sdk/perf';

const perf = createPerfMonitor();

export function PerfPanel() {
  const snapshot = usePerfMonitor(perf);
  const last = snapshot.reports[0];
  return (
    <View>
      <Text>Last interaction: {last ? last.name : '—'}</Text>
      <Text>Duration: {formatDurationMs(last?.totalMs)}</Text>
      <Text>
        Long frames: {last?.cpu.longFrames ?? '—'} ({formatDurationMs(last?.cpu.longFrameMs)})
      </Text>
      <Text>Source: {snapshot.support.longFrames ?? 'unavailable'}</Text>
    </View>
  );
}
```

The `PerfSnapshot` carries `battery`, `pressure`, `inputs` (recent gestures), `reports`
(recent reports, newest first) and `support` (which sources the platform exposes). It is
stable between changes, safe for `useSyncExternalStore`. To disconnect the observers, call
`perf.stop()`; traces keep working, without new CPU data.

### 5. In production: sampling and telemetry

`perfReportToEvent(report, eventName?)` flattens the report into a `TelemetryEvent` (default
name `'perf.interaction'`): each step becomes a `span.<path>.ms` property and scalars are
lifted to the top. Absent values stay `null`, which analytics backends treat as "not set".
Pair it with a low `sampleRate`: every report is one event.

## Recap

- `createInferenceProfiler` times a pipeline with `stage`/`stageSync`/`mark` and
  `report()`; concurrent steps can add up to more than the total.
- `readDeviceProfile` reads RAM through `expo-device` on native; the rest stays `null`.
- `formatDurationMs` formats with `locale`, `maxUnit`, `decimals` and `fallback`.
- `createPerfMonitor` (once, outside React) + `trace`/`span`/`end` measure interactions; on
  native the CPU cost comes from long frames on the JS thread.
- `usePerfMonitor` feeds a panel; `perfReportToEvent` feeds telemetry.
