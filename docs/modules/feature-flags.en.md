# Feature flags

A feature flag turns functionality on and off without shipping a new build or an OTA
update: gradual rollouts (`new-checkout` for 10% of people), kill switches
(`disable-payments` when the gateway is down) and A/B experiments. The module isolates the
app from the vendor behind a minimal interface, `FeatureFlagsAdapter`, and ships adapters
for GrowthBook, LaunchDarkly and an in-memory one. The API is the same as
`tempest-react-sdk`.

```tsx
import {
  FeatureFlagsProvider,
  createInMemoryFlags,
} from 'tempest-react-native-sdk/feature-flags';
import { useFeatureFlag, useFlagValue } from 'tempest-react-native-sdk/hooks';
```

No optional SDK dependency: the vendor SDK (GrowthBook, LaunchDarkly) is installed and
initialised **by the app**, and the adapter receives the ready instance.

!!! info "Web difference: the hooks live in `/hooks`"
    On native, `useFeatureFlag` and `useFlagValue` are exported by
    `tempest-react-native-sdk/hooks`, not by `/feature-flags`. The provider and the
    adapters live in `/feature-flags`.

## The interface

```tsx
import type { FeatureFlagsAdapter, FlagValue } from 'tempest-react-native-sdk/feature-flags';

/** Adapter that keeps everything off: always returns the default. */
export const offAdapter: FeatureFlagsAdapter = {
  isEnabled: (_key, defaultValue = false) => defaultValue,
  get: <T extends FlagValue = FlagValue>(_key: string, defaultValue?: T) => defaultValue as T,
};
```

| Member | Type | Description |
| --- | --- | --- |
| `isEnabled` | `(key, defaultValue?: boolean) => boolean` | Synchronous read of a boolean flag |
| `get` | `<T extends FlagValue>(key, defaultValue?: T) => T` | Read of a `boolean \| string \| number \| null` value |
| `onChange` | `(listener) => () => void` | Optional. Notifies when flags change and returns the unsubscribe |

When the adapter has `onChange`, the hooks re-render components on each notification
(through `useSyncExternalStore`).

## In memory: `createInMemoryFlags`

Good for development, tests and as the initial value while the vendor loads. Returns the
adapter plus a `set(key, value)` that notifies subscribers.

```tsx
import { useEffect } from 'react';

import {
  FeatureFlagsProvider,
  createInMemoryFlags,
} from 'tempest-react-native-sdk/feature-flags';
import { useFeatureFlag, useFlagValue } from 'tempest-react-native-sdk/hooks';
import { ThemedText } from 'tempest-react-native-sdk/ui';

const flags = createInMemoryFlags({ initial: { 'new-feed': false, 'max-items': 20 } });

function Feed() {
  const showNewFeed = useFeatureFlag('new-feed', false);
  const maxItems = useFlagValue<number>('max-items', 10);
  return <ThemedText>{showNewFeed ? `New feed (${maxItems})` : 'Classic feed'}</ThemedText>;
}

export default function FlagsScreen() {
  useEffect(() => {
    const timer = setTimeout(() => flags.set('new-feed', true), 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <FeatureFlagsProvider adapter={flags}>
      <Feed />
    </FeatureFlagsProvider>
  );
}
```

Two seconds later `set` fires `onChange` and `Feed` re-renders on its own.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `initial` | `Record<string, FlagValue>` | `{}` | Initial values |

`isEnabled` on a known flag returns `Boolean(value)`; on an unknown one, the default.

## `FeatureFlagsProvider`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `adapter` | `FeatureFlagsAdapter` | required | The flag backend |
| `children` | `ReactNode` | required | The tree that reads flags |

Create the adapter **outside** the component (or in a `useMemo`): a new adapter on every
render redoes the `onChange` subscription.

## Reading flags: `useFeatureFlag` and `useFlagValue`

| Hook | Signature | Returns |
| --- | --- | --- |
| `useFeatureFlag` | `(key: string, defaultValue = false)` | `boolean` (through `adapter.isEnabled`) |
| `useFlagValue` | `<T extends FlagValue>(key: string, defaultValue?: T)` | `T` (through `adapter.get`, no coercion) |

!!! warning "The hooks require the provider"
    Outside a `<FeatureFlagsProvider>`, both throw
    `Error('useFeatureFlag requires <FeatureFlagsProvider>')`. Unlike `useTelemetry`, there
    is no silent fallback: in tests, mount the provider with `createInMemoryFlags()`.

!!! tip "Always pass a safe default"
    Pass the default that keeps the app working if the vendor is down or still loading:
    `useFeatureFlag('new-checkout', false)`, `useFlagValue<number>('max-items', 10)`.

## GrowthBook

The app creates and initialises `GrowthBook` (from `@growthbook/growthbook`, with
`apiHost`, `clientKey` and attributes) and hands the instance to the adapter:

```tsx
import type { ReactNode } from 'react';

import {
  FeatureFlagsProvider,
  createGrowthBookFeatureFlagsAdapter,
  type GrowthBookLike,
} from 'tempest-react-native-sdk/feature-flags';

export function GrowthBookFlags({
  growthbook,
  children,
}: {
  growthbook: GrowthBookLike;
  children: ReactNode;
}) {
  const adapter = createGrowthBookFeatureFlagsAdapter({ growthbook });
  return <FeatureFlagsProvider adapter={adapter}>{children}</FeatureFlagsProvider>;
}
```

| `FeatureFlagsAdapter` | GrowthBook |
| --- | --- |
| `isEnabled(key, default)` | `growthbook.isOn(key)`; the default only applies if the result is not a boolean |
| `get(key, default)` | `growthbook.getFeatureValue(key, default)` |
| `onChange(listener)` | `growthbook.setRenderer(...)`, installed on the first subscription and fanned out to every listener |

`GrowthBookLike` describes only what the adapter uses (`isOn`, `getFeatureValue`,
`setRenderer?`), so a test mock is enough.

!!! warning "`isEnabled`'s default almost never applies with GrowthBook"
    `isOn` returns `false` for an unknown feature, so `useFeatureFlag('x', true)` reads
    `false` until features load. If the default must be `true`, read it with
    `useFlagValue<boolean>('x', true)`, which passes the default to `getFeatureValue`.

## LaunchDarkly

Works with `@launchdarkly/react-native-client-sdk`, whose `variation`/`on`/`off` has the
same shape as the JS client.

```tsx
import type { ReactNode } from 'react';

import {
  FeatureFlagsProvider,
  createLaunchDarklyFeatureFlagsAdapter,
  type LDClientLike,
} from 'tempest-react-native-sdk/feature-flags';

export function LaunchDarklyFlags({
  client,
  children,
}: {
  client: LDClientLike;
  children: ReactNode;
}) {
  const adapter = createLaunchDarklyFeatureFlagsAdapter({ client });
  return <FeatureFlagsProvider adapter={adapter}>{children}</FeatureFlagsProvider>;
}
```

| `FeatureFlagsAdapter` | LaunchDarkly |
| --- | --- |
| `isEnabled(key, default)` | `client.variation(key, default) === true` |
| `get(key, default)` | `client.variation(key, default)` |
| `onChange(listener)` | `client.on('change', listener)`, with `client.off` on cleanup; without `on`/`off`, it does not subscribe |

!!! warning "Memoise the adapter"
    In the GrowthBook and LaunchDarkly examples the adapter is created on every render,
    which redoes the `onChange` subscription. In production, create it once next to the
    instance (outside the component or with `useMemo(() => create…({ client }), [client])`).

## Your own adapter

The interface is small enough for any vendor (Unleash, Firebase Remote Config, your own
endpoint):

```tsx
import type { FeatureFlagsAdapter, FlagValue } from 'tempest-react-native-sdk/feature-flags';

export function createRemoteFlags(values: Record<string, FlagValue>): FeatureFlagsAdapter {
  const listeners = new Set<() => void>();
  return {
    isEnabled: (key, defaultValue = false) =>
      key in values ? values[key] === true : defaultValue,
    get: <T extends FlagValue = FlagValue>(key: string, defaultValue?: T) =>
      (key in values ? values[key] : defaultValue) as T,
    onChange: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
```

## Recap

- Program against `FeatureFlagsAdapter` (`isEnabled`, `get`, `onChange?`): switching vendor
  does not touch components.
- `FeatureFlagsProvider` is required; the hooks throw without it.
- On native, `useFeatureFlag` and `useFlagValue` come from `tempest-react-native-sdk/hooks`.
- The GrowthBook and LaunchDarkly adapters take the instance the app already created.
- Always pass a safe default. To record who saw which variant, combine with
  [telemetry](telemetry.md).
