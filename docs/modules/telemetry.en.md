# Telemetry

The telemetry module separates the app from the observability vendor. Code always calls
the same interface (`identify`, `track`, `captureException`) and an **adapter** decides
where it goes: the console, Sentry, PostHog or the `/api/app-errors` route of a Tempest
backend. Switching vendor touches no screen. The API is the same as `tempest-react-sdk`.

```tsx
import { TelemetryProvider, useTelemetry } from 'tempest-react-native-sdk/telemetry';
```

The provider, the Sentry and PostHog adapters and `describeAppError` need nothing. The
error reporter (`createAppErrorReporter`) and `createDeviceFacts` use three optional
dependencies, each loaded only when present:

| Package | What for | Without it |
| --- | --- | --- |
| `expo-network` | resend the queue when connectivity returns | the queue is only sent on the next report or `flush()` |
| `expo-device` | the device model (`"iPhone 15 Pro"`) | Android uses the `Platform` model; iOS falls back to `iPhone`/`iPad` |
| `expo-crypto` | the random `device_id` (UUID v4) | uses `crypto.randomUUID` if present; otherwise no `device_id` |

```bash
npx expo install expo-network expo-device expo-crypto
```

## The interface

```tsx
import type {
  TelemetryAdapter,
  TelemetryEvent,
  TelemetryUser,
} from 'tempest-react-native-sdk/telemetry';

const events: TelemetryEvent[] = [];

/** Test adapter that keeps events in memory. */
export const memoryAdapter: TelemetryAdapter = {
  identify: (_user: TelemetryUser | null) => undefined,
  track: (event) => {
    events.push(event);
  },
  captureException: () => undefined,
};
```

| Member | Type | Description |
| --- | --- | --- |
| `init` | `() => void \| Promise<void>` | Optional. Called when the provider mounts |
| `identify` | `(user: TelemetryUser \| null) => void` | Associates the session with a user; `null` clears it |
| `track` | `(event: TelemetryEvent) => void` | Records a product event |
| `captureException` | `(error: unknown, context?) => void` | Reports an error with optional context |
| `flush` | `() => Promise<void> \| void` | Optional. Drains whatever is queued |

`TelemetryUser` has `id?`, `email?`, `name?` and `traits?` (a free-form bag: plan, role,
region). `TelemetryEvent` has `name` and `properties?`.

## Provider and `useTelemetry`

```tsx
import type { ReactNode } from 'react';

import {
  TelemetryProvider,
  consoleTelemetryAdapter,
  useTelemetry,
} from 'tempest-react-native-sdk/telemetry';
import { Button } from 'tempest-react-native-sdk/ui';

export function Telemetry({ children }: { children: ReactNode }) {
  return <TelemetryProvider adapter={consoleTelemetryAdapter}>{children}</TelemetryProvider>;
}

export function BuyButton({ productId }: { productId: string }) {
  const telemetry = useTelemetry();
  return (
    <Button
      label="Buy"
      onPress={() =>
        telemetry?.track({ name: 'checkout.started', properties: { productId } })
      }
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `adapter` | `TelemetryAdapter` | required | The telemetry backend |
| `children` | `ReactNode` | required | The tree |

- `init` runs on mount; `flush` runs on unmount and when `adapter` changes. Create the
  adapter outside the component so it is not restarted on every render.
- `useTelemetry()` returns `null` without a provider, so `telemetry?.track(...)` is dropped
  silently (handy in tests). Unlike the [feature flags](feature-flags.md) hooks, which
  throw.

`consoleTelemetryAdapter` writes every call to the console (the Metro terminal on native).
Use it in development before plugging in the real vendor.

## Sentry

Pass the `@sentry/react-native` namespace (the app installs and configures it):

```tsx
import * as Sentry from '@sentry/react-native';

import { createSentryTelemetryAdapter } from 'tempest-react-native-sdk/telemetry';

export const sentryAdapter = createSentryTelemetryAdapter({
  sentry: Sentry,
  initOptions: { dsn: process.env.EXPO_PUBLIC_SENTRY_DSN },
});
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `sentry` | `SentryLike` | required | The Sentry SDK |
| `initOptions` | `Record<string, unknown>` | none | Passed to `Sentry.init` when the provider mounts |
| `flushTimeout` | `number` | `2000` | Maximum `flush` time, in ms |
| `breadcrumbCategory` | `string` | `'app'` | Category of the breadcrumbs `track` creates |

| `TelemetryAdapter` | Sentry |
| --- | --- |
| `identify(user)` | `setUser` (`name` becomes `username`; `traits` go along) |
| `track(event)` | `addBreadcrumb` at `info` level |
| `captureException(err, ctx)` | `captureException(err, { extra: ctx })` |
| `flush()` | `flush(flushTimeout)` |

!!! tip "Initialise Sentry early"
    The adapter's `init` only runs when `TelemetryProvider` mounts, after the first render.
    To catch start-up crashes, call `Sentry.init` at the top of the root layout and do not
    pass `initOptions`.

## PostHog

```tsx
import PostHog from 'posthog-react-native';

import { createPostHogTelemetryAdapter } from 'tempest-react-native-sdk/telemetry';

const posthog = new PostHog(process.env.EXPO_PUBLIC_POSTHOG_KEY ?? '');

export const posthogAdapter = createPostHogTelemetryAdapter({ posthog });
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `posthog` | `PostHogLike` | required | The PostHog client |
| `init` | `{ apiKey: string; options?: Record<string, unknown> }` | none | When present, the provider calls `posthog.init(apiKey, options)` on mount |

| `TelemetryAdapter` | PostHog |
| --- | --- |
| `identify(user)` | `identify(user.id, { email, name, ...traits })`; `null` calls `reset()`; a user without `id` is ignored |
| `track(event)` | `capture(name, properties)` |
| `captureException(err, ctx)` | `captureException` if the client has it; otherwise an `$exception` event |

!!! info "Web difference: no `init` on native"
    `posthog-react-native` initialises in its constructor. Omit `init`; it exists for
    `posthog-js`.

## App errors to the Tempest backend

`createAppErrorReporter` is the client half of `tempest-fastapi-sdk`'s `app_errors`
module: it sends errors to `POST /api/app-errors` and **survives offline stretches**,
which is when field errors happen. Each error is described (`describeAppError`), stamped
with the device facts of that moment, fitted to the backend's column limits and queued
before it touches the network.

```tsx title="src/lib/appErrors.ts"
import {
  createAppErrorReporter,
  createAppErrorTelemetryAdapter,
  createDeviceFacts,
} from 'tempest-react-native-sdk/telemetry';

declare function currentAccessToken(): string | null;
declare function currentUserId(): string | null;

export const reporter = createAppErrorReporter({
  endpoint: `${process.env.EXPO_PUBLIC_API_URL}/api/app-errors`,
  getToken: () => currentAccessToken(),
  getPrincipal: () => currentUserId(),
  device: createDeviceFacts({ appVersion: '1.4.0' }),
});

export const appErrorAdapter = createAppErrorTelemetryAdapter({ reporter });

reporter.report(new Error('crop failed'), { step: 'crop', size: 0 });
```

!!! info "Where the queue lives"
    On the web the queue goes to `localStorage`. On Android and iOS, without `storage`, it
    goes to AsyncStorage: it is read in the background and what the previous launch left
    is sent once the read finishes. If AsyncStorage's native module is not in the build,
    the queue stays in memory (it survives an offline stretch, **not an app restart**) and
    a `console.warn` says so once in development. `storage: null` forces memory without a
    warning; any `StorageAdapter` (`createExpoStorage()` from the package root, an
    encrypted store) replaces the default.

!!! warning "`endpoint` is the full URL"
    Native has no implicit origin: `'/api/app-errors'` alone does not work. Use
    `${API_URL}/api/app-errors`.

### `createAppErrorReporter` options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `endpoint` | `string` | required | Full URL of the route |
| `getToken` | `() => string \| null \| undefined \| Promise<…>` | none | Current token. The route is public: an error before login goes anonymously |
| `getPrincipal` | `() => string \| number \| null \| undefined` | none | Stable id of who is signed in, read at report time |
| `foreignReports` | `'anonymous' \| 'drop'` | `'anonymous'` | What to do with a report that cannot go out with the current token |
| `device` | `() => AppErrorDeviceSchema` | none | Device facts, read at report time |
| `storage` | `AppErrorQueueStorage \| StorageAdapter \| null` | `localStorage` on web, AsyncStorage on native | Where the queue persists; `null` forces memory |
| `storageKey` | `string` | `'tempest:app-errors'` | Queue key |
| `maxEntries` | `number` | `50` | Maximum distinct reports; the oldest is evicted |
| `fetch` | `typeof fetch` | global `fetch` | For tests or a custom client |
| `autoFlush` | `boolean` | `true` | Sends on every report and when connectivity returns |

### What happens to the queue

| Answer | Effect |
| --- | --- |
| 2xx | removed from the queue |
| 429 | kept; sending pauses for `Retry-After` and resumes on its own |
| 5xx, 408, network failure | kept; the next report, reconnection or a `flush()` retries |
| any other 4xx | dropped: the backend would always refuse that body |

Identical reports raised while waiting are folded into one entry (`count`). Reconnection
is detected through `expo-network`, in place of the browser `online` event.

### The reporter

| Member | Description |
| --- | --- |
| `report(error, context?)` | Queues the error and tries to send it. Never throws |
| `flush()` | Drains the queue now and returns an `AppErrorFlushResult` (`sent`, `dropped`, `pending`, `retryAfterMs`). Concurrent calls share one run |
| `pending()` | The queued entries (`AppErrorQueueEntry[]`), oldest first |
| `clear()` | Empties the queue, stops a flush in flight before its next send and discards reports waiting on an async token |
| `dispose()` | Removes the connectivity listener and the retry timer |

### Logout and whose report is whose

Each report keeps a one-way fingerprint of the token in force when it was raised (never
the token itself). At send time, `Authorization` only goes out if the current token is
**the same one**: an error person A had offline never leaves with person B's token.

- With `foreignReports: 'anonymous'` (default), a report that cannot go with the current
  token leaves without `Authorization` and without `device_id`. Attribution is lost, but
  never misplaced. This also covers the person's own reports from before a refresh.
- With `foreignReports: 'drop'`, every report not proven to belong to whoever is signed in
  now is discarded. **It needs `getPrincipal`**: without it the reporter cannot tell a
  foreign report from the user's own refresh and sends anonymously (a `console.warn` shows
  in dev).
- To erase on logout what was reported during the session, call `reporter.clear()`.

### Device facts: `createDeviceFacts`

Builds the `device` getter with platform, OS, model, app version and an anonymous
`device_id` (a random UUID v4; a stored value that is not a UUID v4 is replaced).

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `appVersion` | `string` | none | Sent as `app_version` |
| `storage` | `StorageAdapter \| null` | AsyncStorage on native | Native addition. Where the `device_id` lives across launches; `null` forces memory |
| `storageKey` | `string` | `'tempest:device-id'` | `device_id` key |
| `platform` | `AppErrorPlatform` | `Platform.OS` | `'ios'`, `'android'`, `'web'` or `'unknown'` |
| `clientHints` | `boolean` | ignored | Only for parity with the web |

| Platform | `os_version` | `device_model` |
| --- | --- | --- |
| Android | `Android <Release>` from `Platform.constants` | `Platform.constants.Model`, then `expo-device` |
| iOS | `iOS <version>` or `iPadOS <version>` | `expo-device` (`"iPhone 15 Pro"`), else `iPhone`/`iPad` |
| Web | from the user agent | from the user agent |

!!! info "Where the `device_id` lives"
    On native, without `storage` the id goes to AsyncStorage. Without AsyncStorage's native
    module (or with `storage: null`) it lives only in memory and each launch looks like a
    new device; in the first case a `console.warn` says so once in development. Since the
    store is async, the saved id is adopted as soon as it is read; reports from the first
    instants may carry the freshly minted id.

With a `getToken`, `device_id` only travels with a report sent **with** `Authorization`: an
anonymous report leaves without it, so the backend cannot join it to the same device's
attributed reports.

### What goes in `message`: `describeAppError`

`describeAppError(error, context?)` turns any thrown value into the `code` + `message`
pair the backend stores. The order follows what is worth most when the backend cuts at
4000 characters: the headline (`Name: message`), the `cause` chain (up to 5 levels,
cycle-safe), the context as JSON and, last, the stack.

```tsx
import { describeAppError } from 'tempest-react-native-sdk/telemetry';

const { code, message } = describeAppError(
  new Error('upload failed', { cause: new TypeError('Network request failed') }),
  { step: 'upload' }
);
```

`code` is the error's `name` (`'Error'`, `'TypeError'`…). The body sent follows
`AppErrorReportSchema` (`code`, `message` and the `AppErrorDeviceSchema` fields); there is
no `user_id`, which the backend takes from the token.

### With `TelemetryProvider`

`createAppErrorTelemetryAdapter({ reporter })` connects the reporter to the provider:
`captureException` becomes `reporter.report` and `flush` becomes `reporter.flush`.
`identify` and `track` do nothing: the backend takes the user from the token and the route
stores errors, not product events.

### More than one destination: `combineTelemetryAdapters`

The provider takes a single adapter. To send errors to the backend **and** events to
PostHog, join the adapters with `combineTelemetryAdapters`:

```tsx
import type { ReactNode } from 'react';

import PostHog from 'posthog-react-native';

import {
  combineTelemetryAdapters,
  createAppErrorReporter,
  createAppErrorTelemetryAdapter,
  createPostHogTelemetryAdapter,
  TelemetryProvider,
} from 'tempest-react-native-sdk/telemetry';

const posthog = new PostHog(process.env.EXPO_PUBLIC_POSTHOG_KEY ?? '');
const reporter = createAppErrorReporter({
  endpoint: `${process.env.EXPO_PUBLIC_API_URL}/api/app-errors`,
});

const adapter = combineTelemetryAdapters(
  createAppErrorTelemetryAdapter({ reporter }),
  createPostHogTelemetryAdapter({ posthog })
);

export function Telemetry({ children }: { children: ReactNode }) {
  return <TelemetryProvider adapter={adapter}>{children}</TelemetryProvider>;
}
```

Every call goes to every adapter, in the order given. An adapter that throws (or whose
`init`/`flush` rejects) does not stop the others and does not reach the caller; in
development the failure shows up in a `console.warn`. `init` and `flush` run in
parallel and resolve once all of them settle.

## Wiring it to `ErrorBoundary`

```tsx
import type { ReactNode } from 'react';

import { ErrorBoundary } from 'tempest-react-native-sdk/error-boundary';
import { useTelemetry } from 'tempest-react-native-sdk/telemetry';
import { ErrorState } from 'tempest-react-native-sdk/ui';

export function ReportedBoundary({ children }: { children: ReactNode }) {
  const telemetry = useTelemetry();
  return (
    <ErrorBoundary
      onError={(error, info) =>
        telemetry?.captureException(error, { componentStack: info.componentStack })
      }
      fallback={({ error, reset }) => <ErrorState description={error.message} onRetry={reset} />}>
      {children}
    </ErrorBoundary>
  );
}
```

Mount `ReportedBoundary` **inside** `TelemetryProvider`. See
[Error Boundary](error-boundary.md).

## Recap

- Program against `TelemetryAdapter`; the provider runs `init` on mount and `flush` on
  unmount.
- `useTelemetry()` returns `null` without a provider; use `telemetry?.`.
- Sentry and PostHog take the instance the app created; on native PostHog needs no `init`.
- `createAppErrorReporter` queues errors for `/api/app-errors`; on native the queue and
  the `createDeviceFacts` `device_id` live in AsyncStorage by default (memory, with a
  development warning, without the native module).
- The token only travels with a report raised under it; `foreignReports: 'drop'` needs
  `getPrincipal`; call `clear()` on logout.
- Several destinations in one provider: `combineTelemetryAdapters(...adapters)`.
- For technical logs, use the [logger](logger.md).
