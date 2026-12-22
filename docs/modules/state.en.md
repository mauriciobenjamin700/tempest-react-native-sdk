# State

The `tempest-react-native-sdk/store` module creates **typed global state** with Zustand's
API: `createStore` for the store (with optional persistence) and `createSelectors` for one
hook per field.

```tsx
import { createSelectors, createStore } from 'tempest-react-native-sdk/store';
```

No peer is required. Default persistence uses
`@react-native-async-storage/async-storage`, which you install if you don't have it yet:

```bash
npx expo install @react-native-async-storage/async-storage
```

Without it (or in an Expo Go/dev build lacking the native module), `"local"` falls back to
memory with a `console.warn`: the app works, but nothing survives closing it.

!!! info "Difference from web"
    `tempest-react-sdk` wraps Zustand. The native SDK does **not** depend on Zustand: the
    store is a compatible implementation over `useSyncExternalStore`, with the same
    `getState`/`setState`/`subscribe`/`getInitialState` and the same
    `useStore(selector)` hook. Middlewares other than `persist` (`devtools`, `immer`,
    `subscribeWithSelector`) don't exist.

## `createStore` — the in-memory store

`createStore(initializer)` takes Zustand's `(set, get, api) => state`
(`StateCreator<T>`) and returns a hook (`UseBoundStore<T>`):

```tsx title="src/stores/cart.tsx"
import { Text, View } from 'react-native';
import { createStore } from 'tempest-react-native-sdk/store';
import { Button } from 'tempest-react-native-sdk/ui';

interface CartItem {
  id: string;
  name: string;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  add: (item: Omit<CartItem, 'quantity'>) => void;
  clear: () => void;
}

export const useCart = createStore<CartState>((set) => ({
  items: [],
  add: (item) =>
    set((state) => {
      const existing = state.items.find((entry) => entry.id === item.id);
      if (existing) {
        return {
          items: state.items.map((entry) =>
            entry.id === item.id ? { ...entry, quantity: entry.quantity + 1 } : entry
          ),
        };
      }
      return { items: [...state.items, { ...item, quantity: 1 }] };
    }),
  clear: () => set({ items: [] }),
}));

export function CartBadge() {
  const items = useCart((state) => state.items);
  const total = items.reduce((sum, item) => sum + item.quantity, 0);
  return <Text>{total} items</Text>;
}

export function AddCoffee() {
  const add = useCart((state) => state.add);
  return (
    <View>
      <Button label="Add coffee" onPress={() => add({ id: 'coffee', name: 'Coffee' })} />
    </View>
  );
}
```

- `useCart()` returns the whole state; `useCart(selector)` returns a slice, and the
  component re-renders only when it changes (compared with `Object.is`).
- `set(partial)` shallow-merges; `set(partial, true)` replaces the whole state.
- A `set` that returns the same reference notifies nobody.

!!! warning "The selector must return a stable value"
    `useCart((s) => ({ items: s.items }))` creates a new object on every read and
    re-renders on every change (or loops). Select one field at a time, or use
    `createSelectors`.

## `createStore` with persistence

Pass `persist` in the second argument (`CreateStoreOptions<T>`). On every change the store
writes `{ state, version }` (Zustand's format) under `name`, and the stored value is
shallow-merged back on hydration.

```tsx title="src/stores/settings.ts"
import { useEffect, useState } from 'react';
import { createStore } from 'tempest-react-native-sdk/store';

interface Settings {
  theme: 'light' | 'dark' | 'system';
  fontScale: number;
  lastScreen: string;
  setTheme: (theme: Settings['theme']) => void;
}

export const useSettings = createStore<Settings>(
  (set) => ({
    theme: 'system',
    fontScale: 1,
    lastScreen: '/',
    setTheme: (theme) => set({ theme }),
  }),
  {
    persist: {
      name: 'my-app-settings',
      storage: 'local',
      version: 2,
      partialize: (state) => ({ theme: state.theme, fontScale: state.fontScale }),
      migrate: (persisted, version) => {
        const old = persisted as { theme?: Settings['theme']; scale?: number };
        if (version < 2) return { theme: old.theme ?? 'system', fontScale: old.scale ?? 1 };
        return old as Partial<Settings>;
      },
    },
  }
);

export function useSettingsHydrated(): boolean {
  const persist = useSettings.persist;
  const [hydrated, setHydrated] = useState(persist?.hasHydrated() ?? true);
  useEffect(() => {
    if (!persist) return;
    return persist.onFinishHydration(() => setHydrated(true));
  }, [persist]);
  return hydrated;
}
```

### `persist` options

| `CreateStorePersistOptions<T>` option | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `string` | — | Storage key. |
| `storage` | `"local" \| "session" \| StorageAdapter` | `"local"` | See the table below. |
| `partialize` | `(state: T) => Partial<T>` | whole state | What to store. Functions don't survive JSON, so store data only. |
| `version` | `number` | `0` | Version of the stored shape. |
| `migrate` | `(persisted: unknown, version: number) => T \| Partial<T> \| Promise<…>` | — | Called when the stored version differs from `version`. |

| `storage` | On Android/iOS | On web |
| --- | --- | --- |
| `"local"` | AsyncStorage | `localStorage` |
| `"session"` | Memory, for as long as the JS runtime lives (phones have no session storage) | Memory |
| `StorageAdapter` | Whatever adapter you pass — for example `createSecureStorage()` from [`/auth`](auth.md) | same |

Read or write failures become a `console.warn` prefixed with `[tempest/store]`; the store
keeps working in memory.

### Hydration

With `persist`, the hook gains `useStore.persist` (`StorePersistApi`):

| Member | Description |
| --- | --- |
| `hasHydrated()` | `true` after the stored value was read. |
| `onFinishHydration(listener)` | Called when a hydration finishes — right away, if it already finished. Returns an unsubscribe function. |
| `rehydrate()` | Reads storage again. Calls made while a hydration is running share the same read (same promise). |
| `clearStorage()` | Deletes the stored key (in-memory state stays). |

!!! warning "Stored state arrives after the first render"
    Native storage is asynchronous: on the first render the store holds the initial
    values. Wait for `hasHydrated()` before rendering what depends on them, as
    `useSettingsHydrated` does above.

What happens when the app changes the store while hydration is still reading:

- A `setState` made **before** hydration finishes is kept. The fields it changed stay out
  of the merge, and the other stored fields come in as usual.
- Nothing is written until the merge ran — writing earlier would clobber the stored value
  with the initial state before it is read. When hydration finishes and the app changed
  something meanwhile, the merged state is written once.
- `onFinishHydration` registered **after** hydration finished calls the listener right
  away (and stays subscribed for a later `rehydrate()`). That is why `useSettingsHydrated`
  above does not need to check `hasHydrated()` before subscribing.
- Two concurrent `rehydrate()` calls share a single hydration: the second neither restarts
  the read nor lets the merge overwrite what the app changed meanwhile.

!!! tip
    `persist` is optional in the type (`useSettings.persist?`), because it only exists
    when you configure persistence.

## `createSelectors` — one hook per field

`createSelectors(store)` adds `store.use.<field>()` for each key of the initial state. Each
hook subscribes only to its field.

```tsx title="src/stores/counter.tsx"
import { Text } from 'react-native';
import { createSelectors, createStore } from 'tempest-react-native-sdk/store';

interface CounterState {
  count: number;
  label: string;
  increment: () => void;
}

export const useCounter = createSelectors(
  createStore<CounterState>((set) => ({
    count: 0,
    label: 'Clicks',
    increment: () => set((state) => ({ count: state.count + 1 })),
  }))
);

export function CounterLabel() {
  const count = useCounter.use.count();
  const label = useCounter.use.label();
  return <Text>{`${label}: ${count}`}</Text>;
}

export function resetCounter(): void {
  useCounter.setState({ count: 0 });
}
```

The return type is `WithSelectors<typeof store>`. Hooks are created from the keys present
in the initial state; a field added later through `set` gets no `use.<field>`.

!!! info
    The session store from `createAuthStore` (in [`/auth`](auth.md)) is not a
    `UseBoundStore` — it has its own `persist` and a `setState` limited to
    `user`/`token` — so `createSelectors` does not apply to it. Use
    `useAuthStore((s) => s.user)`.

## Reading state outside React

The hook carries the store API (`StoreApi<T>`), so it works in a service, an interceptor or
a notification handler:

```tsx
import { useCart } from '@/stores/cart';

export function cartSnapshot(): number {
  return useCart.getState().items.length;
}

const unsubscribe = useCart.subscribe((state, previous) => {
  if (state.items.length !== previous.items.length) {
    console.info('cart changed', state.items.length);
  }
});

export function stopWatchingCart(): void {
  unsubscribe();
}

export function emptyCart(): void {
  useCart.getState().clear();
  useCart.setState(useCart.getInitialState(), true);
}
```

| Member | Description |
| --- | --- |
| `getState()` | Current state. |
| `getInitialState()` | State returned by the initializer. |
| `setState(partial, replace?)` | Same as the initializer's `set`. |
| `subscribe(listener)` | `listener(state, previous)` on every change (`StoreListener<T>`). Returns an unsubscribe function. |

## Recap

- `createStore` has Zustand's shape without depending on it.
- Selectors return a stable value; for several fields, `createSelectors`.
- `persist` writes to AsyncStorage (or the adapter you pass) and hydrates after the first
  render — wait for `hasHydrated()` or `onFinishHydration` (which fires right away if it
  already finished). A `setState` made before that is not lost.
- `partialize`, `version` and `migrate` control the stored shape.
- `getState`/`setState`/`subscribe` work outside React.

### See also

- [Auth](auth.md) — `createAuthStore`
- [Preferences](../tutorial/preferences.md)
