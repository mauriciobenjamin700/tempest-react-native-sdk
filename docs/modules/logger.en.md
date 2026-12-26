# Logger

`createLogger` builds a structured logger with levels (`debug` < `info` < `warn` <
`error`), nested namespaces and pluggable **sinks**: the console during development,
Sentry or a remote collector in production. The API is the same as `tempest-react-sdk`.

```tsx
import { createLogger, consoleSink } from 'tempest-react-native-sdk/logger';
```

The subpath needs no optional dependency: it is plain TypeScript.

!!! info "Logger ≠ telemetry"
    The logger is for **technical diagnostics** (state, attempts, failures). Product
    events (`signup`, `purchase`) and exceptions that must reach a dashboard go through
    [telemetry](telemetry.md), which has its own adapters.

## Your first logger

```tsx title="src/lib/log.ts"
import { createLogger } from 'tempest-react-native-sdk/logger';

export const log = createLogger({ level: __DEV__ ? 'debug' : 'warn' });

log.debug('screen mounted');
log.info('order created', { orderId: 42 });
log.warn('cache expired', { key: 'orders' });
log.error('sync failed', { attempt: 3 });
```

Each call takes the message and, optionally, a context object. Anything below `level` is
discarded **before** it reaches any sink.

### `createLogger(options?)`

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `level` | `'debug' \| 'info' \| 'warn' \| 'error'` | `'info'` | Minimum level that reaches the sinks |
| `sinks` | `LoggerSink[]` | `[consoleSink]` | Where each entry goes, in order |
| `namespace` | `string` | none | `[namespace]` prefix applied to the message |

It returns a `Logger`: `debug`, `info`, `warn`, `error` (all `(message, context?) => void`)
and `child(namespace)`.

!!! tip "Where it shows up on React Native"
    `consoleSink` writes to `console.*`. On Android and iOS Metro forwards that to the
    terminal running `npx expo start`; on web it goes to the browser console. `debug` uses
    `console.log` because some runtimes hide `console.debug`.

## Namespaces with `child`

`child(ns)` returns a logger with the same level and sinks that prefixes the message.
Grandchildren join the names with `:`.

```tsx
import { createLogger } from 'tempest-react-native-sdk/logger';

const log = createLogger({ level: 'debug' });
const syncLog = log.child('sync');
const uploadLog = syncLog.child('upload');

syncLog.info('starting');
uploadLog.warn('chunk resent', { offset: 1024 });
```

The lines come out as `[sync] starting` and `[sync:upload] chunk resent`.

## Custom sinks

A sink is just a function `(entry: LogEntry) => void`. A `LogEntry` carries:

| Field | Type | Description |
| --- | --- | --- |
| `level` | `LogLevel` | The call's level |
| `message` | `string` | The message, already prefixed with the namespace |
| `context` | `Record<string, unknown> \| undefined` | The object passed to the call |
| `timestamp` | `number` | `Date.now()` at call time |

To write to the console **and** ship to a collector, combine sinks in the array:

```tsx
import { consoleSink, createLogger, type LoggerSink } from 'tempest-react-native-sdk/logger';

const remoteSink: LoggerSink = (entry) => {
  if (entry.level !== 'error') return;
  void fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/logs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  }).catch(() => undefined);
};

export const log = createLogger({ level: 'info', sinks: [consoleSink, remoteSink] });
```

!!! warning "A throwing sink does not crash the app"
    Each sink runs inside a `try/catch`: if one throws, the error is swallowed and the
    following sinks still receive the entry. A rejected `Promise`, however, is not caught
    by that `try` — handle `.catch` inside the sink itself, as above.

### A Sentry sink

```tsx
import * as Sentry from '@sentry/react-native';
import { createLogger, type LoggerSink } from 'tempest-react-native-sdk/logger';

const sentrySink: LoggerSink = (entry) => {
  Sentry.addBreadcrumb({
    level: entry.level === 'warn' ? 'warning' : entry.level,
    message: entry.message,
    data: entry.context,
  });
};

export const log = createLogger({ sinks: [sentrySink] });
```

`@sentry/react-native` is not an SDK dependency: install it only if you use it.

## Logging HTTP requests

`createApiClient` accepts a `logger` with `debug` and `warn` (`ApiClientLogger`), and this
`Logger` fits as is. See [HTTP](http.md).

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
import { createLogger } from 'tempest-react-native-sdk/logger';

const log = createLogger({ level: 'debug' });

export const api = createApiClient({
  baseURL: process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8000',
  logger: log.child('http'),
});
```

## Real-time logs (buffer + in-app overlay)

During Expo development, bouncing between the device and the Metro terminal slows down
debugging. `createLogBuffer` keeps the latest entries in a bounded in-memory ring buffer,
and `LogOverlay` / `LogViewer` display them live inside the app with level filtering,
text search, clear, expandable JSON context and an optional copy callback.

```tsx title="src/lib/log.ts"
import {
  consoleSink,
  createBufferSink,
  createLogBuffer,
  createLogger,
} from 'tempest-react-native-sdk/logger';

export const logBuffer = createLogBuffer({ maxEntries: 500 });

export const log = createLogger({
  level: __DEV__ ? 'debug' : 'warn',
  sinks: [consoleSink, createBufferSink(logBuffer)],
});
```

Mount `LogOverlay` at the root of the app during development. The floating button uses
the theme tokens (`neutralSolid`/`neutralOnSolid` with a contrasting border, or
`dangerSolid`/`dangerOnSolid` when any `error` is recorded) and displays the live entry
count:

```tsx title="src/app/_layout.tsx"
import * as Clipboard from 'expo-clipboard';
import { LogOverlay } from 'tempest-react-native-sdk/logger';
import { logBuffer } from '../lib/log';

export default function RootLayout() {
  return (
    <>
      <Slot />
      <LogOverlay
        buffer={logBuffer}
        enabled={__DEV__}
        onCopy={(text) => Clipboard.setStringAsync(text)}
      />
    </>
  );
}
```

### Labels, copy feedback and long messages

The built-in labels of `LogViewer` and `LogOverlay` read the `tempest.logViewer.*`
catalog keys from `I18nProvider` and accept `locale` and
`labels?: Partial<LogViewerLabels>` (`copy`, `copied`, `clear`, `close`,
`filterPlaceholder`, `empty`). With no `locale`, `labels` or `I18nProvider`, the labels
stay in English for compatibility with `0.4.0`.

- Pressing copy briefly switches the button label to `copied` (~2 s) and clears the timer
  on close or unmount. When `onCopy` throws, returns `false`, or returns a rejected/`false`
  `Promise`, the confirmation state is not shown.
- Messages with `>= 40` characters or any newline expand on press even without
  `context`, wrapping long unbroken strings without horizontal overflow.

For a custom diagnostics screen, call `useLogEntries(buffer, filter)` directly — it uses
`useSyncExternalStore` so updates stay tear-free:

```tsx
import { useLogEntries } from 'tempest-react-native-sdk/logger';

const errors = useLogEntries(logBuffer, { level: 'error', namespace: 'sync' });
```

## Real-time streaming (WebSocket and HTTP)

To stream logs live to a local dev server or remote collector without crashing the app:

```tsx
import {
  consoleSink,
  createBufferSink,
  createHttpLogSink,
  createLogBuffer,
  createLogger,
  createWebSocketLogSink,
} from 'tempest-react-native-sdk/logger';

const logBuffer = createLogBuffer();

const wsSink = createWebSocketLogSink({
  url: 'ws://10.0.2.2:9090/logs',
  enabled: __DEV__,
});

const httpSink = createHttpLogSink({
  url: 'https://api.example.com/logs',
  batchSize: 20,
  flushIntervalMs: 2000,
  enabled: !__DEV__,
});

export const log = createLogger({
  level: __DEV__ ? 'debug' : 'warn',
  sinks: [consoleSink, createBufferSink(logBuffer), wsSink.sink, httpSink.sink],
});
```

- `createWebSocketLogSink` queues entries while disconnected (bounded by `maxQueue`,
  default `200`), flushes on open and reconnects automatically with backoff. Call
  `wsSink.close()` on teardown.
- `createHttpLogSink` posts `{ entries: LogEntry[] }` batches when `batchSize` is reached
  or every `flushIntervalMs`. Call `httpSink.flush()` / `httpSink.dispose()` as needed.
- Both accept `enabled: false` (no-op with no socket or timer) and `onError` to observe
  transport failures without crashing the app.

## Recap

- `createLogger({ level, sinks, namespace })`; the default is `level: 'info'` with `consoleSink`.
- Anything below `level` never reaches the sinks.
- `child(ns)` inherits level and sinks and prefixes `[parent:ns]`.
- A sink is `(entry: LogEntry) => void`; a throwing sink is isolated from the others.
- `createLogBuffer` + `createBufferSink` + `LogOverlay`/`LogViewer` give you an in-app real-time console.
- `createWebSocketLogSink` and `createHttpLogSink` stream logs in real time with bounded queues and isolated errors.
- For product events and exceptions on a dashboard, use [telemetry](telemetry.md).
