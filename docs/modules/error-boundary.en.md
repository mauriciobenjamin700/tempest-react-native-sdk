# Error Boundary

`ErrorBoundary` catches an error thrown while any descendant renders and shows a fallback
in place of the broken screen. `useErrorHandler` extends that to asynchronous errors, which
React does not catch on its own. The API is the same as `tempest-react-sdk`.

```tsx
import { ErrorBoundary, useErrorHandler } from 'tempest-react-native-sdk/error-boundary';
```

No optional dependency: error boundaries are a React feature, not a DOM one, so they work
the same on Android, iOS and web.

!!! info "Why it matters on a phone"
    Without a boundary, a render error in a release build unmounts the whole tree and the
    app closes or goes blank. With one, only the broken branch becomes a fallback with a
    retry button, and the rest keeps running.

## Typical use

`fallback` takes a fixed node or a render prop that receives `{ error, reset }`. The render
prop is the recommended form:

```tsx title="src/app/_layout.tsx"
import { Slot, usePathname } from 'expo-router';

import { ErrorBoundary } from 'tempest-react-native-sdk/error-boundary';
import { createLogger } from 'tempest-react-native-sdk/logger';
import { ErrorState } from 'tempest-react-native-sdk/ui';

const log = createLogger();

export default function RootLayout() {
  const pathname = usePathname();

  return (
    <ErrorBoundary
      resetKeys={[pathname]}
      onError={(error, info) => log.error(error.message, { stack: info.componentStack })}
      fallback={({ error, reset }) => (
        <ErrorState description={error.message} onRetry={reset} />
      )}>
      <Slot />
    </ErrorBoundary>
  );
}
```

### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | required | The protected tree |
| `fallback` | `ReactNode \| ((props: ErrorBoundaryRenderProps) => ReactNode)` | required | What shows in place of the tree when it throws |
| `onError` | `(error: Error, info: ErrorInfo) => void` | none | Called from `componentDidCatch`; forward to a logger or telemetry |
| `resetKeys` | `readonly unknown[]` | none | When any value changes (by `Object.is`) or the length changes, the boundary resets itself |

`ErrorBoundaryRenderProps` has `error: Error` (what was thrown) and `reset: () => void`
(clears the state and renders the children again).

!!! tip "`resetKeys` clears the error on navigation"
    With `resetKeys={[pathname]}` (Expo Router's `usePathname()`), the boundary recovers on
    its own when the person changes route. Without it, the fallback stays on screen until a
    manual `reset()`.

!!! warning "In development the red screen comes first"
    In dev mode React Native still shows LogBox (the red screen) for an error the boundary
    caught; dismiss it to see the fallback. Release builds show only the fallback.

!!! tip "A ready-made error page"
    `ErrorPage`, from `tempest-react-native-sdk/screens`, is a full screen that accepts
    `error` and `reset`. Since the render prop is **called** rather than mounted as a
    component, use `fallback={(props) => <ErrorPage {...props} />}`: that way the
    `ErrorPage` hooks run inside a real component.

```tsx
import type { ReactNode } from 'react';

import { ErrorBoundary } from 'tempest-react-native-sdk/error-boundary';
import { ErrorPage } from 'tempest-react-native-sdk/screens';

export function CrashShield({ children }: { children: ReactNode }) {
  return <ErrorBoundary fallback={(props) => <ErrorPage {...props} />}>{children}</ErrorBoundary>;
}
```

## Asynchronous errors with `useErrorHandler`

Boundaries only catch errors thrown **during render**, in a lifecycle method or in a
constructor. A failure in `onPress`, a timer, a WebSocket or a `Promise` happens outside
render and React never sees it. `useErrorHandler()` returns a stable function that
rethrows the error inside a `setState`, forcing a render that the nearest boundary catches.

```tsx
import { useEffect, useState } from 'react';

import { useErrorHandler } from 'tempest-react-native-sdk/error-boundary';
import { ThemedText } from 'tempest-react-native-sdk/ui';

async function loadBalance(): Promise<number> {
  const response = await fetch('https://example.com/api/balance');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as number;
}

export function Balance() {
  const throwError = useErrorHandler();
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    loadBalance().then(setBalance).catch(throwError);
  }, [throwError]);

  return <ThemedText>{balance === null ? '…' : `$ ${balance}`}</ThemedText>;
}
```

- A value that is not an `Error` (a string, an object) is wrapped in `new Error(String(value))`.
- **An abort does not take the screen down:** an error whose `name` is `AbortError`,
  `SessionSupersededError` or `ResumableUploadSupersededError`, or that has
  `isCancelledError: true`, is dropped silently. A request the person cancelled, or one
  that belonged to a session that already ended, is not a crash. The rule is the one of
  `isAbortLikeError` in [HTTP](http.md).

## Through `AppProviders`

`AppProviders` (package root) mounts `ErrorBoundary` as the **outermost** layer, above
query, theme and i18n. It is opt-in: it only mounts when you pass `errorBoundary`.

```tsx
import type { ReactNode } from 'react';

import { AppProviders } from 'tempest-react-native-sdk';
import { ErrorState } from 'tempest-react-native-sdk/ui';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AppProviders
      errorBoundary={{
        fallback: ({ error, reset }) => <ErrorState description={error.message} onRetry={reset} />,
      }}>
      {children}
    </AppProviders>
  );
}
```

## Where to put boundaries

- **One global** in the root layout (through `AppProviders` or by hand): the safety net.
- **Local ones** around optional widgets (a chart, a map, a side feed), so an isolated
  failure does not take the whole screen. Each has its own `fallback` and `resetKeys`.

## Recap

- `ErrorBoundary` catches render errors; `fallback` is a fixed node or `({ error, reset })`.
- `onError(error, info)` takes the error to the [logger](logger.md) or [telemetry](telemetry.md).
- `resetKeys={[pathname]}` resets the boundary on route change.
- `useErrorHandler()` brings asynchronous errors to the boundary and ignores aborts.
- `AppProviders` mounts the global boundary when given `errorBoundary`.
- In dev LogBox shows before the fallback; in release, only the fallback.
