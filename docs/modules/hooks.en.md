# Utility hooks

Every React Native app rewrites the same bits of logic: "wait until the user stops
typing", "open and close this bottom sheet", "keep this value on the device", "poll every
5 seconds until the payment lands". Each looks trivial, but each has a trap: a timer not
cleared on unmount, an old response arriving after the new one, a `useEffect` that
re-runs on every render because the callback is an inline arrow. 🪝

The `tempest-react-native-sdk/hooks` subpath packages these patterns as small, tested,
independent hooks:

```tsx
import { useDebounce, useDisclosure, useToggle } from 'tempest-react-native-sdk/hooks';
```

The subpath's only peer is `expo` itself, which every Expo app already has. Two hooks use
required peers of the package, installed together with the SDK:

| Hook | Uses | For |
| --- | --- | --- |
| `useLocalStorage` | `@react-native-async-storage/async-storage` | the default storage (`createExpoStorage()`) |
| `useCamera` | `expo-image-picker` | the default camera and library adapter |

```bash
npx expo install @react-native-async-storage/async-storage expo-image-picker
```

!!! info "Difference from the web"
    Names, arguments and return values match `tempest-react-sdk`. What changes is
    what lies underneath: Android and iOS have no DOM, `window`, `matchMedia` or global
    keyboard events. When a hook needs one of those, it uses the native counterpart
    (`useWindowDimensions`, `AppState`, `AccessibilityInfo`) or returns props for you to
    spread on the view. Each section below says what diverges.

!!! tip "Every hook stands alone"
    No hook needs a provider, with two exceptions: `useFeatureFlag` / `useFlagValue`
    require a `FeatureFlagsProvider`, and `useDescribeApiError` reads an `I18nProvider`
    **if** there is one. Everything else works in any component.

## Catalog by purpose

### State

| Hook | What it does |
| --- | --- |
| `useToggle(initial?)` | `[value, { toggle, setTrue, setFalse, set }]` |
| `useDisclosure(initial?)` | `[opened, { open, close, toggle }]` for modals, sheets and drawers |
| `useCounter(initial?, { min, max })` | clamped counter |
| `useListState(initial?)` | array as state with immutable handlers |
| `useMap(initial?)` / `useSet(initial?)` | reactive `Map` and `Set` |
| `useQueue({ initialValues, limit })` | FIFO queue with a limit and an overflow buffer |
| `usePagination(page?, size?)` | `page` / `size` with `reset()` |
| `useDraftFilters(initial, options?)` | draft × applied for server-side filters |
| `useClientFilter(items, search, keys)` | local filter ignoring case and accents |
| `moveItem(items, from, to)` | pure function to reorder an array |

### Async and time

| Hook | What it does |
| --- | --- |
| `useAsync(fn, deps?, { immediate })` | `idle / pending / success / error` state of one call |
| `usePoll(factory, options)` | periodic polling without overlapping calls |
| `useDebounce(value, delay?)` | value that only changes after `delay` ms of stillness |
| `useThrottle(value, delay)` | value that changes at most every `delay` ms |
| `useInterval(fn, delay)` / `useTimeout(fn, delay)` | declarative `setInterval` / `setTimeout` |
| `useCountdown(durationMs, startedAt, options?)` | time left, computed from the clock |
| `useTypewriter(text, speedMs)` | reveals a text one character at a time |

### Refs and performance

| Hook | What it does |
| --- | --- |
| `useLatestRef(value)` | stable ref that always points at the latest value |
| `useStableCallback(fn)` | stable-identity function calling the latest `fn` |
| `usePrevious(value)` | value from the previous render |
| `useIsFirstRender()` | `true` on the first render only |
| `useDeepMemo(value)` | keeps the reference while the value is structurally equal |

### Screen, appearance and app lifecycle

| Hook | What it does |
| --- | --- |
| `useWindowSize()` | `{ width, height }` in dp |
| `useBreakpoint()` / `BREAKPOINTS` | reactive breakpoint (`xs` … `2xl`) |
| `useMediaQuery(query)` | CSS media query evaluated on native |
| `usePrefersReducedMotion()` | the OS "reduce motion" setting |
| `useDocumentVisibility()` | `'visible'` / `'hidden'` from `AppState` |
| `useIdle(timeout?)` / `notifyUserActivity()` / `IdleActivityBoundary` | idle user |
| `useLocalStorage(key, default, options?)` | state persisted on the device |

### Accessibility, gestures and input

| Hook | What it does |
| --- | --- |
| `announce()` / `useAnnounce()` / `clearAnnouncer()` | speaks a message through the screen reader |
| `useLongPress(ref, fn, options?)` | long press with a movement tolerance |
| `useLongPressHandlers(fn, options?)` | long-press handlers + `wasLongPress()` |
| `usePushToTalk(options)` | hold to talk (a button on native, a key on the web) |
| `useSortable(options)` | drag to reorder, with an accessible path |

### Integration with other modules

| Hook | What it does |
| --- | --- |
| `useFeatureFlag(key)` / `useFlagValue(key)` | read flags from the `FeatureFlagsProvider` |
| `useDescribeApiError()` | `describeApiError` translated by the `I18nProvider` |
| `useEventStream(url, options)` / `useTicketEventStream(options)` | Server-Sent Events tied to the component lifecycle |
| `usePixCharge(initial, options)` | follows a Pix charge to its final state |
| `useCamera(adapter?)` / `CameraContext` | photo and library with permissions |
| `useTorch(active?)` | `CameraView` torch |
| `useMediaDevices()` | lists media devices (web only) |
| `useLinkStats(connection, options?)` | throughput, resolution and RTT of a WebRTC connection |
| `useAIChatStream(options)` | `AIChat` state machine over any stream |
| `useNotificationInbox(options?)` | the app's notification inbox |

## State

### On/off — `useToggle`

```tsx
import { Switch, Text, View } from 'react-native';

import { useToggle } from 'tempest-react-native-sdk/hooks';

export default function NotificationsSetting() {
  const [enabled, { set, setFalse }] = useToggle(true);

  return (
    <View>
      <Text>Notifications {enabled ? 'on' : 'off'}</Text>
      <Switch value={enabled} onValueChange={set} />
      <Text onPress={setFalse}>Turn everything off</Text>
    </View>
  );
}
```

The helpers object is memoized: it can go to a `React.memo` child without breaking
memoization.

### Open and close — `useDisclosure`

Same idea, with overlay names. `open`, `close` and `toggle` have a stable identity.

```tsx
import { Modal, Pressable, Text, View } from 'react-native';

import { useDisclosure } from 'tempest-react-native-sdk/hooks';

export default function FilterButton() {
  const [opened, { open, close }] = useDisclosure();

  return (
    <View>
      <Pressable accessibilityRole="button" onPress={open}>
        <Text>Filters</Text>
      </Pressable>
      <Modal visible={opened} onRequestClose={close} animationType="slide">
        <Pressable accessibilityRole="button" onPress={close}>
          <Text>Close</Text>
        </Pressable>
      </Modal>
    </View>
  );
}
```

!!! tip
    Pass `close` to the `Modal`'s `onRequestClose`: that is what the Android back button
    calls.

### Bounded counter — `useCounter`

```tsx
import { Button, Text, View } from 'react-native';

import { useCounter } from 'tempest-react-native-sdk/hooks';

export default function QuantityPicker() {
  const [quantity, { increment, decrement, reset }] = useCounter(1, { min: 1, max: 10 });

  return (
    <View>
      <Button title="-" onPress={decrement} />
      <Text accessibilityLiveRegion="polite">{quantity}</Text>
      <Button title="+" onPress={increment} />
      <Button title="Reset" onPress={reset} />
    </View>
  );
}
```

| Argument | Type | Default | Description |
| --- | --- | --- | --- |
| `initial` | `number` | `0` | initial value (clamped too) |
| `options.min` | `number` | — | lower bound |
| `options.max` | `number` | — | upper bound |

The handlers are `increment`, `decrement`, `set(value)` and `reset()`; all honour `min`
and `max`.

### List as state — `useListState`

Every handler produces a new array and has a stable identity.

```tsx
import { Button, FlatList, Text, View } from 'react-native';

import { useListState } from 'tempest-react-native-sdk/hooks';

export default function ShoppingList() {
  const [items, handlers] = useListState<string>(['Rice', 'Beans']);

  return (
    <View style={{ flex: 1 }}>
      <Button title="Add coffee" onPress={() => handlers.append('Coffee')} />
      <Button title="Move last to top" onPress={() => handlers.reorder({ from: items.length - 1, to: 0 })} />
      <FlatList
        data={items}
        keyExtractor={(item, index) => `${item}-${index}`}
        renderItem={({ item, index }) => (
          <Text onLongPress={() => handlers.remove(index)}>{item}</Text>
        )}
      />
    </View>
  );
}
```

| Handler | Signature |
| --- | --- |
| `append` / `prepend` | `(...items: T[]) => void` |
| `insert` | `(index: number, ...items: T[]) => void` |
| `remove` | `(...indices: number[]) => void` |
| `reorder` | `({ from, to }) => void` |
| `setItem` | `(index: number, item: T) => void` |
| `setState` | `(items: T[]) => void` |
| `apply` | `(fn: (item, index) => T) => void` |
| `clear` | `() => void` |

### Reactive `Map` and `Set` — `useMap` / `useSet`

Mutating a `Map` kept in `useState` does not re-render. These hooks swap the reference on
every real change, and a no-op (deleting a key that is not there) keeps the reference.

```tsx
import { FlatList, Text } from 'react-native';

import { useSet } from 'tempest-react-native-sdk/hooks';

const PHOTOS = ['a', 'b', 'c', 'd'];

export default function PhotoGrid() {
  const selection = useSet<string>();

  return (
    <FlatList
      data={PHOTOS}
      extraData={selection.set}
      ListHeaderComponent={<Text>{selection.size} selected</Text>}
      renderItem={({ item }) => (
        <Text
          accessibilityRole="checkbox"
          accessibilityState={{ checked: selection.has(item) }}
          onPress={() => selection.toggle(item)}
        >
          {item}
        </Text>
      )}
    />
  );
}
```

| Hook | Returns |
| --- | --- |
| `useMap<K, V>(initial?)` | `{ map, set, delete, clear, get, has, size }` |
| `useSet<T>(initial?)` | `{ set, add, delete, clear, has, toggle, size }` |

!!! tip
    Pass `selection.set` (or `map`) as the `FlatList`'s `extraData`: since the reference
    changes on every update, the list knows it has to redraw its rows.

### FIFO queue — `useQueue`

Items beyond `limit` are not dropped: they wait in an internal buffer and move into
`queue` as room frees up (after `cleanQueue()` or an `update` that shrinks it). Good for
a stack of notices that shows at most three at a time.

```tsx
import { Button, Text, View } from 'react-native';

import { useQueue } from 'tempest-react-native-sdk/hooks';

export default function UploadQueue() {
  const { queue, add, update, cleanQueue, size } = useQueue<string>({ limit: 3 });

  return (
    <View>
      <Button title="Enqueue" onPress={() => add(`file-${Date.now()}`)} />
      <Button title="Finish the first" onPress={() => update((current) => current.slice(1))} />
      <Button title="Clear visible" onPress={cleanQueue} />
      <Text>{size} visible</Text>
      {queue.map((name) => (
        <Text key={name}>{name}</Text>
      ))}
    </View>
  );
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `initialValues` | `T[]` | `[]` | initial items |
| `limit` | `number` | `Infinity` | how many stay visible in `queue` |

### Pagination — `usePagination`

`page` and `size` state for paginated lists. `reset()` goes back to page 1 without
touching the size.

```tsx
import { Button, Text, View } from 'react-native';

import { usePagination } from 'tempest-react-native-sdk/hooks';

export default function Pager() {
  const { page, size, setPage, setSize, reset } = usePagination(1, 20);

  return (
    <View>
      <Text>
        Page {page} · {size} per page
      </Text>
      <Button title="Next" onPress={() => setPage(page + 1)} />
      <Button title="50 per page" onPress={() => setSize(50)} />
      <Button title="First" onPress={reset} />
    </View>
  );
}
```

| Argument | Type | Default |
| --- | --- | --- |
| `initialPage` | `number` | `1` |
| `initialSize` | `number` | `50` |

### Draft × applied — `useDraftFilters`

In a server-side filter, the controls edit a **draft** freely and the query only sees it
when the user applies. `applied` keeps its reference while nothing new is applied, so it
can sit in a query key.

```tsx
import { Button, Modal, Text, TextInput, View } from 'react-native';

import { useDisclosure, useDraftFilters } from 'tempest-react-native-sdk/hooks';

interface OrderFilters {
  search: string;
  status: 'all' | 'open' | 'closed';
}

export default function OrderFilterSheet() {
  const [opened, { open, close }] = useDisclosure();
  const filters = useDraftFilters<OrderFilters>(
    { search: '', status: 'all' },
    { onApply: (applied) => console.log('new query with', applied) }
  );

  return (
    <View>
      <Text>Applied: {JSON.stringify(filters.applied)}</Text>
      <Button
        title="Filters"
        onPress={() => {
          filters.discard();
          open();
        }}
      />
      <Modal visible={opened} onRequestClose={close}>
        <TextInput
          value={filters.draft.search}
          onChangeText={(search) => filters.set({ search })}
          placeholder="Search order"
        />
        <Button title="Open only" onPress={() => filters.set({ status: 'open' })} />
        <Button
          title="Apply"
          disabled={!filters.isDirty}
          onPress={() => {
            filters.apply();
            close();
          }}
        />
        <Button title="Clear" onPress={filters.clear} />
      </Modal>
    </View>
  );
}
```

| Field | Description |
| --- | --- |
| `draft` | what the controls edit; changes on every keystroke |
| `applied` | what the query reads; changes only on `apply()` / `clear()` |
| `isDirty` | whether the draft differs from what is applied |
| `set(patch)` | edits the draft (partial object or updater); never applies |
| `apply(patch?)` | publishes the draft; with `patch`, merges and publishes in one call |
| `clear()` | resets draft **and** applied to the initial value |
| `discard()` | drops the draft without publishing (`onApply` does not run) |

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `onApply` | `(applied: T) => void` | — | runs on every `apply()` and `clear()`; the place to reset the page |
| `isEqual` | `(a: T, b: T) => boolean` | structural equality | drives `isDirty` and the stability of `applied` |

!!! warning
    Like `useState`, `initial` is only read on the first render. Changing the object
    later does not change what `clear()` restores.

### Local filter — `useClientFilter`

Filters a list already in memory. With a list of keys it ignores case and accents
("joao" finds "João"). With an empty search it returns `items` itself, keeping its
reference for `FlatList`.

```tsx
import { useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';

import { useClientFilter, useDebounce } from 'tempest-react-native-sdk/hooks';

interface Contact extends Record<string, unknown> {
  id: string;
  name: string;
  city: string;
}

const CONTACTS: Contact[] = [
  { id: '1', name: 'João Silva', city: 'São Paulo' },
  { id: '2', name: 'Ana Souza', city: 'Recife' },
];

export default function ContactSearch() {
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 200);
  const visible = useClientFilter(CONTACTS, debounced, ['name', 'city']);

  return (
    <View style={{ flex: 1 }}>
      <TextInput value={search} onChangeText={setSearch} placeholder="Search" />
      <FlatList
        data={visible}
        keyExtractor={(contact) => contact.id}
        renderItem={({ item }) => <Text>{item.name}</Text>}
      />
    </View>
  );
}
```

The third argument also takes a predicate `(item, search) => boolean`; `search` arrives
trimmed and lowercased.

!!! warning
    Declare the keys array outside the component (or with `useMemo`). It is a dependency
    of the internal `useMemo`: a new array literal on every render recomputes the filter
    every time.

### Reorder an array — `moveItem`

A pure function, not a hook: moves `from` to `to` and returns a new array. When nothing
moves or an index is out of range, it returns the input itself. It is the natural pair of
[`useSortable`](#drag-to-reorder-usesortable)'s `onReorder`.

```tsx
import { moveItem } from 'tempest-react-native-sdk/hooks';

export const reordered = moveItem(['a', 'b', 'c'], 0, 2);
```

## Async and time

### One async call — `useAsync`

Tracks the state of an async function. Stale results are discarded: an older call
finishing after a newer one, or finishing after `reset()` or unmount, does not touch the
state.

```tsx
import { ActivityIndicator, Button, Text, View } from 'react-native';

import { useAsync } from 'tempest-react-native-sdk/hooks';

async function fetchQuote(): Promise<string> {
  const response = await fetch('https://api.example.com/quote');
  return response.text();
}

export default function Quote() {
  const quote = useAsync(fetchQuote, [], { immediate: true });

  if (quote.isPending) return <ActivityIndicator />;
  if (quote.isError) return <Button title="Try again" onPress={() => void quote.run()} />;

  return (
    <View>
      <Text>{quote.data}</Text>
      <Button title="Another one" onPress={() => void quote.run()} />
    </View>
  );
}
```

| Argument | Type | Default | Description |
| --- | --- | --- | --- |
| `asyncFn` | `() => Promise<T>` | — | the function; the latest closure is always used |
| `deps` | `readonly unknown[]` | `[]` | re-run triggers (only with `immediate`) |
| `options.immediate` | `boolean` | `false` | runs on mount and whenever `deps` change |

Returns `{ status, data, error, isPending, isSuccess, isError, run, reset }`. `run()`
resolves with the data or **rejects** with the error; with `immediate` the rejection is
captured in state and never surfaces as an unhandled rejection.

!!! tip
    For cached server data, prefer [`useQuery`](./query.md). `useAsync` is the minimal
    primitive for a one-shot call.

### Polling — `usePoll`

Calls `factory` every `interval` ms, never with two calls in flight (the next round is
only scheduled once the previous one settles).

```tsx
import { Button, Text, View } from 'react-native';

import { usePoll } from 'tempest-react-native-sdk/hooks';

interface Job {
  id: string;
  state: 'queued' | 'running' | 'done';
}

async function fetchJob(): Promise<Job> {
  const response = await fetch('https://api.example.com/jobs/42');
  return (await response.json()) as Job;
}

export default function JobStatus() {
  const { data, error, loading, stop, start } = usePoll(fetchJob, {
    interval: 3000,
    stopWhen: (job) => job.state === 'done',
  });

  return (
    <View>
      <Text>{loading ? 'Checking…' : (data?.state ?? '—')}</Text>
      {error ? <Text>Failed; retrying.</Text> : null}
      <Button title="Pause" onPress={stop} />
      <Button title="Resume" onPress={start} />
    </View>
  );
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `interval` | `number` | — | interval in ms; changing it restarts the loop |
| `disabled` | `boolean` | `false` | pauses the loop |
| `stopWhen` | `(data: T) => boolean` | — | ends the loop when it returns `true` |
| `onError` | `(error: unknown) => void` | — | called on every failure; the loop goes on |

Returns `{ data, error, loading, stop, start }`. `loading` is `true` only until the first
response.

!!! warning "Background"
    Timers only run while the OS lets JS run. On iOS a suspended app silently stops
    polling. To pause explicitly, tie `disabled` to
    [`useDocumentVisibility`](#app-visibility-usedocumentvisibility).

### Debounce and throttle — `useDebounce` / `useThrottle`

`useDebounce` returns the value only after `delay` ms without changes (default `300`).
`useThrottle` emits on the leading edge and again with the trailing value once the
interval passes: use it for scroll offsets and gesture values.

```tsx
import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import { useDebounce, useThrottle } from 'tempest-react-native-sdk/hooks';

export default function SearchAndScroll() {
  const [text, setText] = useState('');
  const query = useDebounce(text, 400);
  const [offset, setOffset] = useState(0);
  const throttledOffset = useThrottle(offset, 100);

  return (
    <View style={{ flex: 1 }}>
      <TextInput value={text} onChangeText={setText} placeholder="Search" />
      <Text>Searching for: {query}</Text>
      <Text>Scroll: {Math.round(throttledOffset)}</Text>
      <ScrollView
        scrollEventThrottle={16}
        onScroll={(event) => setOffset(event.nativeEvent.contentOffset.y)}
      >
        <View style={{ height: 2000 }} />
      </ScrollView>
    </View>
  );
}
```

| Hook | Default `delay` |
| --- | --- |
| `useDebounce(value, delay?)` | `300` |
| `useThrottle(value, delay)` | required |

### Declarative timers — `useInterval` / `useTimeout`

Pass `null` as `delay` to pause/disable. The callback is read through a ref: an inline
arrow does not restart the timer on every render.

```tsx
import { useState } from 'react';
import { Button, Text, View } from 'react-native';

import { useInterval, useTimeout, useToggle } from 'tempest-react-native-sdk/hooks';

export default function Stopwatch() {
  const [seconds, setSeconds] = useState(0);
  const [running, { toggle }] = useToggle(false);
  const [hintVisible, { setFalse: hideHint }] = useToggle(true);

  useInterval(() => setSeconds((current) => current + 1), running ? 1000 : null);
  useTimeout(hideHint, 5000);

  return (
    <View>
      {hintVisible ? <Text>Tap start</Text> : null}
      <Text>{seconds}s</Text>
      <Button title={running ? 'Pause' : 'Start'} onPress={toggle} />
    </View>
  );
}
```

`useTimeout` restarts when `delay` changes.

### Countdown — `useCountdown`

Recomputes the time left from `Date.now()` on every tick. So a slow JS thread, the app
going to the background or a drifting timer cannot make it disagree with the clock, and a
remount resumes instead of restarting. It stops at zero.

```tsx
import { useState } from 'react';
import { Button, Text, View } from 'react-native';

import { useCountdown } from 'tempest-react-native-sdk/hooks';

export default function ResendCode() {
  const [sentAt, setSentAt] = useState(() => Date.now());
  const remaining = useCountdown(60_000, sentAt);

  return (
    <View>
      <Button
        title={remaining > 0 ? `Resend in ${Math.ceil(remaining / 1000)}s` : 'Resend code'}
        disabled={remaining > 0}
        onPress={() => setSentAt(Date.now())}
      />
      <Text>{remaining} ms</Text>
    </View>
  );
}
```

| Argument | Type | Default | Description |
| --- | --- | --- | --- |
| `durationMs` | `number` | — | length of the window |
| `startedAt` | `number` | — | epoch ms the window opened |
| `options.tickMs` | `number` | `1000` | recompute cadence; ~50 to drive a progress bar |

### Text one character at a time — `useTypewriter`

Changing `text` restarts the reveal without flashing the whole string for a frame. A
`speedMs` of `0` or less renders at once: that is how you honour "reduce motion".

```tsx
import { Pressable, Text } from 'react-native';

import { usePrefersReducedMotion, useTypewriter } from 'tempest-react-native-sdk/hooks';

export default function Greeting() {
  const reduced = usePrefersReducedMotion();
  const { displayedText, isComplete, skip } = useTypewriter(
    "Hi! Let's set up your app.",
    reduced ? 0 : 40
  );

  return (
    <Pressable onPress={skip} accessibilityLabel="Hi! Let's set up your app.">
      <Text>{displayedText}</Text>
      {isComplete ? null : <Text>Tap to skip</Text>}
    </Pressable>
  );
}
```

!!! tip "Accessibility"
    Always offer `skip`, and give the container the full text as `accessibilityLabel`,
    so the screen reader never reads a truncated prefix.

## Refs and performance

### Fresh value without re-creating anything — `useLatestRef`

A stable ref whose `current` is always the latest render's value. It is the escape hatch
for reading current state inside something that must not be re-created: an interval, a
subscription, a listener registered once on mount. The assignment happens during render
on purpose, so no effect ever reads the previous value.

```tsx
import { useEffect, useState } from 'react';
import { AppState, Text, TextInput, View } from 'react-native';

import { useLatestRef } from 'tempest-react-native-sdk/hooks';

export default function DraftAutosave() {
  const [draft, setDraft] = useState('');
  const draftRef = useLatestRef(draft);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') console.log('saving', draftRef.current);
    });
    return () => subscription.remove();
  }, [draftRef]);

  return (
    <View>
      <TextInput value={draft} onChangeText={setDraft} />
      <Text>{draft.length} characters</Text>
    </View>
  );
}
```

### Stable callback — `useStableCallback`

Returns a fixed-identity function that always calls the latest callback. Use it to pass
an inline handler to a memoized child without re-rendering it.

```tsx
import { memo, useState } from 'react';
import { Button, Text, View } from 'react-native';

import { useStableCallback } from 'tempest-react-native-sdk/hooks';

const SaveButton = memo(function SaveButton({ onSave }: { onSave: () => void }) {
  return <Button title="Save" onPress={onSave} />;
});

export default function Editor() {
  const [title, setTitle] = useState('Draft');
  const save = useStableCallback(() => console.log('saving', title));

  return (
    <View>
      <Text onPress={() => setTitle(`${title}!`)}>{title}</Text>
      <SaveButton onSave={save} />
    </View>
  );
}
```

### Previous value, first render and deep memo

| Hook | Returns |
| --- | --- |
| `usePrevious(value)` | the previous commit's value, `undefined` on the first |
| `useIsFirstRender()` | `true` on the first render, `false` afterwards |
| `useDeepMemo(value)` | the previous reference while the value is structurally equal |

```tsx
import { useEffect } from 'react';
import { Text } from 'react-native';

import { useDeepMemo, useIsFirstRender, usePrevious } from 'tempest-react-native-sdk/hooks';

export default function Score({ score, tags }: { score: number; tags: string[] }) {
  const previous = usePrevious(score);
  const isFirst = useIsFirstRender();
  const stableTags = useDeepMemo(tags);

  useEffect(() => {
    console.log('tags really changed', stableTags);
  }, [stableTags]);

  const trend = previous === undefined ? '' : score > previous ? '▲' : '▼';
  return (
    <Text>
      {score} {isFirst ? '' : trend}
    </Text>
  );
}
```

!!! info
    Under `StrictMode`, the second development render already sees `false` from
    `useIsFirstRender`: treat it as "first committed render", not a render counter.
    `useDeepMemo` compares `Set`, `Map`, `Date`, `RegExp` and binary buffers by content.

## Screen, appearance and app lifecycle

### Window size — `useWindowSize`

`{ width, height }` in dp, from `useWindowDimensions`. Follows rotation, split screen,
foldables and browser resizes on the web.

```tsx
import { Text } from 'react-native';

import { useWindowSize } from 'tempest-react-native-sdk/hooks';

export default function SizeBadge() {
  const { width, height } = useWindowSize();
  return <Text>{`${Math.round(width)} × ${Math.round(height)} dp`}</Text>;
}
```

!!! info "Difference from the web"
    There is no SSR `{ 0, 0 }` phase: the first render already has the real size.

### Breakpoints — `useBreakpoint` / `BREAKPOINTS`

Same keys and thresholds as the web SDK, measured in dp instead of CSS px. A phone is
`isMobile`, a portrait tablet `isTablet`, and a large landscape tablet (or the desktop
browser) `isDesktop`.

```tsx
import { View } from 'react-native';

import { BREAKPOINTS, useBreakpoint } from 'tempest-react-native-sdk/hooks';

export default function ResponsiveGrid({ children }: { children: React.ReactNode }) {
  const { isMobile, above, width } = useBreakpoint();
  const columns = isMobile ? 1 : above('xl') ? 4 : 2;

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', maxWidth: Math.min(width, BREAKPOINTS['2xl']) }}>
      <View style={{ width: `${100 / columns}%` }}>{children}</View>
    </View>
  );
}
```

| Key | `xs` | `sm` | `md` | `lg` | `xl` | `2xl` |
| --- | --- | --- | --- | --- | --- | --- |
| min width (dp) | 480 | 640 | 768 | 1024 | 1280 | 1536 |

| Field | Description |
| --- | --- |
| `current` | largest breakpoint reached (`xs` below 640) |
| `width` | width in dp |
| `above(bp)` / `below(bp)` | `width >= bp` / `width < bp` |
| `isMobile` | below `md` |
| `isTablet` | from `md` up to `lg` (exclusive) |
| `isDesktop` | `lg` and up |

On web with SSR, the server render and the first hydration pass see width `0` (`xs`), so
the HTML matches; the real width lands right after. Android and iOS are unchanged.

### Media query — `useMediaQuery`

On the web (react-native-web) the query goes to `window.matchMedia`, as in the web SDK.
Android and iOS have no CSS engine: the query is evaluated against the window size, the
color scheme and the reduced-motion setting.

```tsx
import { Text } from 'react-native';

import { useMediaQuery } from 'tempest-react-native-sdk/hooks';

export default function LayoutHint() {
  const isLandscape = useMediaQuery('(orientation: landscape)');
  const isWideDark = useMediaQuery('(min-width: 768px) and (prefers-color-scheme: dark)');

  return <Text>{isLandscape ? 'Landscape' : 'Portrait'} {isWideDark ? '· wide and dark' : ''}</Text>;
}
```

| Feature supported on native | Note |
| --- | --- |
| `min-width`, `max-width`, `min-height`, `max-height` | the number is read as dp |
| `orientation` | `portrait` / `landscape` |
| `prefers-color-scheme` | no scheme set counts as `light` |
| `prefers-reduced-motion` | `reduce` / `no-preference` |
| `and`, `,` (or), leading `not`, `screen` / `all` | combinators |

!!! warning
    Any other feature (`hover`, `pointer`, resolution) is `false` on native. The unit is
    ignored too: `48em` becomes `48` dp. For breakpoints prefer `useBreakpoint`.

### Reduced motion — `usePrefersReducedMotion`

Reads the iOS/Android "reduce motion" setting (or `prefers-reduced-motion` on the web)
through `AccessibilityInfo`, and follows changes.

```tsx
import { useEffect, useRef } from 'react';
import { Animated } from 'react-native';

import { usePrefersReducedMotion } from 'tempest-react-native-sdk/hooks';

export default function FadeIn({ children }: { children: React.ReactNode }) {
  const reduced = usePrefersReducedMotion();
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, { toValue: 1, duration: reduced ? 0 : 300, useNativeDriver: true }).start();
  }, [opacity, reduced]);

  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}
```

!!! info
    The OS query is asynchronous: the app's **first** use starts at `false` (an
    animation may run for a frame). Later mounts start from the last value seen.

### App visibility — `useDocumentVisibility`

The native counterpart of `document.visibilityState`, from `AppState`: `background` maps
to `'hidden'`; `active` and iOS's transient `inactive` (app switcher, Control Center, a
call banner) map to `'visible'`, since the UI is still on screen.

```tsx
import { Text } from 'react-native';

import { useDocumentVisibility, usePoll } from 'tempest-react-native-sdk/hooks';

async function fetchUnread(): Promise<number> {
  const response = await fetch('https://api.example.com/unread');
  return Number(await response.text());
}

export default function UnreadBadge() {
  const visibility = useDocumentVisibility();
  const { data } = usePoll(fetchUnread, { interval: 10_000, disabled: visibility === 'hidden' });

  return <Text>{data ?? 0}</Text>;
}
```

### Idle user — `useIdle` / `IdleActivityBoundary`

`true` after `timeout` ms without activity (default `60000`), `false` again on the next
activity. On the web, activity is the same set of `window` events as the web SDK. Android
and iOS have **no global touch event**: the root view of `TempestProvider` (mounted by
`AppProviders`) forwards every touch to the hook, and the keyboard opening and the app
returning to the foreground count too. Inside the provider there is nothing to wire:

```tsx
import { Text } from 'react-native';

import { useIdle } from 'tempest-react-native-sdk/hooks';

export default function KioskScreen() {
  const idle = useIdle(30_000);

  return <Text>{idle ? 'Tap to continue' : 'Welcome'}</Text>;
}
```

A React Native `Modal` opens in its own window on Android and iOS, and touches inside it
do not pass through the app root. The SDK overlays that open such a window (`Modal`,
`Drawer`, `ConfirmDialog`, `BottomSheet`, `Popover`, `DropdownMenu`, `ContextMenu`,
`Lightbox`, `Tour`, the pickers and `DatePicker`) already forward their touches. Only a
React Native `Modal` your app opens itself needs help: wrap its content in
`IdleActivityBoundary`, a `View` that
forwards the touches (your own `onTouchStart` still runs); it also serves an app that does
not mount `TempestProvider`:

```tsx
import type { ReactNode } from 'react';
import { Modal } from 'react-native';

import { IdleActivityBoundary } from 'tempest-react-native-sdk/hooks';

export function KioskModal({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <Modal visible={open}>
      <IdleActivityBoundary style={{ flex: 1 }}>{children}</IdleActivityBoundary>
    </Modal>
  );
}
```

Activity that is not a touch (a barcode reader, a hardware key) goes in through
`notifyUserActivity()`, which resets every mounted `useIdle`.

### Persisted state — `useLocalStorage`

The native counterpart of the web SDK's `useLocalStorage`: same arguments and same first
three tuple items. Native storage is asynchronous, so the first render returns
`defaultValue` and the stored value arrives once the read resolves. The fourth item,
`hydrated`, says when that happened.

```tsx
import { ActivityIndicator, Button, Text, View } from 'react-native';

import { useLocalStorage } from 'tempest-react-native-sdk/hooks';

export default function OnboardingGate() {
  const [seen, setSeen, forget, hydrated] = useLocalStorage('onboarding-seen', false);

  if (!hydrated) return <ActivityIndicator />;

  return (
    <View>
      <Text>{seen ? 'Welcome back' : 'First time here?'}</Text>
      <Button title="Got it" onPress={() => setSeen(true)} />
      <Button title="Show the intro again" onPress={forget} />
    </View>
  );
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `serialize` | `(value: T) => string` | `JSON.stringify` | how to write |
| `deserialize` | `(raw: string) => T` | `JSON.parse` | how to read |
| `storage` | `StorageAdapter` | one shared `createExpoStorage()` (AsyncStorage) | where to write |

Returns `[value, setValue, remove, hydrated]`. `setValue` takes a value or an updater;
`remove` deletes the key and goes back to `defaultValue`.

!!! tip
    - A `setValue` made before hydration wins over the stored value.
    - Every instance with the same adapter and key stays in sync inside the app (the
      counterpart of the web `storage` event between tabs).
    - A failed write, or a value that cannot be deserialized, is swallowed as on the web:
      the app keeps going without persistence. For secrets (tokens), pass
      `createSecureStorage` from [`/auth`](./auth.md) as `storage`.

    For theme and profile preferences the SDK already has `useUserPreferences`; see
    [Preferences and storage](../tutorial/preferences.md).

## Accessibility

### Talking to the screen reader — `announce` / `useAnnounce` / `clearAnnouncer`

For transient messages a screen reader user cannot see: a filter narrowed the list, a
row was saved, an upload failed. Not for content already on screen with an accessibility
role.

```tsx
import { Button } from 'react-native';

import { announce, useAnnounce } from 'tempest-react-native-sdk/hooks';

export function reportSyncFailure(): void {
  announce('Sync failed', 'assertive');
}

export default function SaveRow() {
  const say = useAnnounce();
  return <Button title="Save" onPress={() => say('Row saved')} />;
}
```

| Platform | How it speaks |
| --- | --- |
| Android / iOS | `AccessibilityInfo.announceForAccessibilityWithOptions`: `'polite'` queues at low priority, `'assertive'` interrupts at high priority (iOS honours both; TalkBack announces immediately either way) |
| Web | the web SDK's shared pair of DOM live regions, since react-native-web's `announceForAccessibility` is a no-op |

Empty messages are ignored. `clearAnnouncer()` removes the web live regions (test
teardown) and is a no-op on native.

!!! warning
    Never wrap streaming text (an AI answer arriving token by token). Announce its edges:
    "Generating answer…" and "Answer ready".

## Gestures and input

### Long press with a ref — `useLongPress`

Calls `fn` after `delay` ms of holding, cancelled if the finger moves more than
`moveThreshold` dp or lifts early.

```tsx
import { useRef, type ComponentRef } from 'react';
import { Text, View } from 'react-native';

import { useLongPress } from 'tempest-react-native-sdk/hooks';

export default function MessageBubble() {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const touchProps = useLongPress(ref, () => console.log('open menu'), { delay: 400 });

  return (
    <View ref={ref} {...touchProps}>
      <Text>Hold to see options</Text>
    </View>
  );
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `delay` | `number` | `500` | hold time, in ms |
| `moveThreshold` | `number` | `10` | movement (dp) that cancels |

!!! info "Difference from the web"
    A native view ref cannot take listeners, so on Android and iOS **spread the returned
    props** on the same view. On the web the hook also listens to pointer events on
    `ref.current`; both paths share one timer. For a plain `Pressable`, its own
    `onLongPress` + `delayLongPress` is the idiomatic path.

### Long press with handlers — `useLongPressHandlers`

Returns handlers ready to spread plus `wasLongPress()`, so the `onPress` that follows a
hold does not fire too.

```tsx
import { Pressable, Text } from 'react-native';

import { useLongPressHandlers } from 'tempest-react-native-sdk/hooks';

export default function FileRow({ name }: { name: string }) {
  const { wasLongPress, ...handlers } = useLongPressHandlers(() => console.log('select', name), {
    delayMs: 600,
  });

  return (
    <Pressable
      {...handlers}
      onPress={() => {
        if (wasLongPress()) return;
        console.log('open', name);
      }}
    >
      <Text>{name}</Text>
    </Pressable>
  );
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `delayMs` | `number` | `500` | hold time before `onLongPress` |
| `disabled` | `boolean` | `false` | every handler becomes a no-op |

The touch handlers (`onTouchStart`, `onTouchMove`, `onTouchEnd`, `onTouchCancel`) work on
every platform; the mouse and `onContextMenu` handlers only fire on the web. `onTouchMove`
tolerates 10 dp of finger jitter, and `onTouchCancel` (native only) covers a parent
`ScrollView` taking the touch over.

### Hold to talk — `usePushToTalk`

On the web it is the web SDK's keyboard binding (`keydown`/`keyup` on the `code`,
auto-repeat ignored, text fields left alone, `blur` releasing). Android and iOS have no
global keyboard events, so the hook **returns press handlers** for a talk button, which
work on the web too.

```tsx
import { Pressable, Text } from 'react-native';

import {
  DEFAULT_PUSH_TO_TALK_KEY,
  pushToTalkKeyLabel,
  usePushToTalk,
} from 'tempest-react-native-sdk/hooks';

export default function TalkButton({ muted }: { muted: boolean }) {
  const pressHandlers = usePushToTalk({
    onDown: () => console.log('mic open'),
    onUp: () => console.log('mic closed'),
    enabled: !muted,
  });

  return (
    <Pressable accessibilityRole="button" {...pressHandlers}>
      <Text>Hold to talk ({pushToTalkKeyLabel(DEFAULT_PUSH_TO_TALK_KEY)} on a keyboard)</Text>
    </Pressable>
  );
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `code` | `string` | `'Space'` (`DEFAULT_PUSH_TO_TALK_KEY`) | `KeyboardEvent.code` on the web |
| `onDown` | `() => void` | — | once on press |
| `onUp` | `() => void` | — | on release, going to the background, disabling or unmount |
| `enabled` | `boolean` | `true` | turning it off releases first |

`PUSH_TO_TALK_KEYS` lists the keys worth offering in a settings screen (`{ code, label }`,
pt-BR labels), and `pushToTalkKeyLabel(code)` returns a code's label. For another
language, `pushToTalkKeys(locale)` and `pushToTalkKeyLabel(code, locale)` use the
`tempest.pushToTalk.*` table (English for `en`/`en-*`, pt-BR otherwise). Native
addition.

!!! tip
    In an English app, use `pushToTalkKeys('en')` ("Space", "Left Ctrl") instead of
    `PUSH_TO_TALK_KEYS`.

!!! info "Difference from the web"
    The return value (`{ onPressIn, onPressOut }`) is an addition: the web SDK hook
    returns `void`. The app going to the background is the native counterpart of `blur`
    and releases too.

### Drag to reorder — `useSortable`

Native port of the web `useSortable`, with an accessibility path of equal standing. The
hook never mutates your data: `onReorder` fires once per committed move, and you apply it
with `moveItem`.

```tsx
import { useState } from 'react';
import { Text, View } from 'react-native';

import { moveItem, useSortable } from 'tempest-react-native-sdk/hooks';

export default function PriorityList() {
  const [tasks, setTasks] = useState(['Answer emails', 'Review PR', 'Lunch']);
  const sortable = useSortable({
    itemCount: tasks.length,
    onReorder: ({ from, to }) => setTasks((current) => moveItem(current, from, to)),
    roleDescription: 'Reorderable item',
  });

  return (
    <View {...sortable.getListProps()}>
      {tasks.map((task, index) => (
        <View
          key={task}
          style={{ padding: 16, opacity: sortable.activeIndex === index ? 0.5 : 1 }}
          {...sortable.getItemProps(index)}
        >
          <Text>{task}</Text>
        </View>
      ))}
    </View>
  );
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `itemCount` | `number` | — | total items (across groups); a change cancels a drag |
| `onReorder` | `(target: SortableDropTarget) => void` | — | `{ from, to, fromGroup?, toGroup? }` |
| `disabled` | `boolean` | `false` | blocks all interaction |
| `roleDescription` | `string` | `tempest.sortable.roleDescription`; with no provider nor `locale`, `'Sortable item'` | hint the screen reader reads on each item |
| `locale` | `TempestLocale` | the `I18nProvider` language | language of the default hint ("Item reordenável" / "Sortable item") |

Returns `activeIndex`, `overIndex`, `activeGroup`, `overGroup`, `getItemProps(index,
group?)`, `getEmptyGroupProps(group)`, `getListProps()`, `cancel()` and `setContainer`
(a no-op kept for parity).

!!! info "Difference from the web"
    - The responder system replaces pointer events. Hit-testing uses each item's
      `onLayout` frame, relative to its parent: the items must be children of **one**
      container. Inside a `ScrollView`, touching an item drags instead of scrolling.
    - The keyboard path becomes accessibility actions: each item is `adjustable`;
      `activate` picks up/drops, `increment`/`decrement` (VoiceOver: swipe up/down) move,
      `escape` cancels.
    - Spread `getItemProps` **last** (or merge the `ref`): the `ref` drops the item's
      frame when it unmounts.

## Integration with other modules

### Feature flags — `useFeatureFlag` / `useFlagValue`

Read a flag from the nearest `FeatureFlagsProvider` and re-render when it changes;
without a provider they throw an `Error`. Full reference in
[Feature flags](feature-flags.md#reading-flags-usefeatureflag-and-useflagvalue).

### API error message — `useDescribeApiError`

`describeApiError` with the "offline" and "validation" sentences translated by the
nearest `I18nProvider` (keys `tempest.error.offline` and `tempest.error.validation`),
falling back to the built-in pt-BR or en sentence for the active locale. Without a
provider it uses pt-BR.

```tsx
import { Text } from 'react-native';

import { useAsync, useDescribeApiError } from 'tempest-react-native-sdk/hooks';

export default function ProfileLoader({ load }: { load: () => Promise<string> }) {
  const describe = useDescribeApiError();
  const profile = useAsync(load, [], { immediate: true });

  if (profile.isError) {
    return <Text>{describe(profile.error, 'Could not load the profile.')}</Text>;
  }
  return <Text>{profile.data ?? '…'}</Text>;
}
```

The third argument takes the same options as `describeApiError` (`codes`, `statuses`,
`useDetail`, and the sentences, which win over the translated ones). See
[HTTP](./http.md) and [i18n](./i18n.md).

### Server-Sent Events — `useEventStream` / `useTicketEventStream`

Open an SSE stream while the component is mounted and close it on unmount; the ticket
version requests a fresh ticket on every connection. See [`useEventStream`](sse.md#hook-useeventstream)
and [`useTicketEventStream`](sse.md#ticket-authentication-createticketeventstream-and-useticketeventstream).

### Pix charge — `usePixCharge`

Follows a Pix charge until the backend says it is final, by polling or push. Full
reference in [Payments](payments.md#following-the-charge-usepixcharge).

### Camera and library — `useCamera` / `CameraContext`

Photo and library with permission state; `CameraContext` swaps the adapter for the tree.
Full reference in [Camera](camera.md#photos-adapters-and-usecamera).

### Torch — `useTorch`

Torch state for an `expo-camera` `CameraView`. On native the torch is the declarative
`enableTorch` prop, so the hook takes whether the camera is live and you render
`<CameraView enableTorch={torch.on} />`.

```tsx
import { CameraView } from 'expo-camera';
import { Button, View } from 'react-native';

import { useTorch } from 'tempest-react-native-sdk/hooks';

export default function Scanner({ active }: { active: boolean }) {
  const torch = useTorch(active);

  return (
    <View style={{ flex: 1 }}>
      {active ? <CameraView style={{ flex: 1 }} enableTorch={torch.on} /> : null}
      <Button title={torch.on ? 'Turn off' : 'Turn on'} disabled={!torch.supported} onPress={() => void torch.toggle()} />
    </View>
  );
}
```

Returns `{ supported, on, set(next), toggle() }`; `set` and `toggle` resolve `false` when
the camera is not live.

!!! info "Difference from the web"
    The web hook takes a `MediaStream`. Here `supported` only means "a camera is
    mounted": `expo-camera` gives no capability probe, and a front camera without a lamp
    simply stays dark.

### Media devices — `useMediaDevices`

On the web it is the web SDK's `useMediaDevices` (`enumerateDevices` + `devicechange`).
**Android and iOS have no enumeration API** reachable from the Expo modules, so there the
hook returns `supported: false` and empty lists.

```tsx
import { Text, View } from 'react-native';

import { useMediaDevices } from 'tempest-react-native-sdk/hooks';

export default function MicPicker() {
  const { supported, audioInputs, labelsAvailable } = useMediaDevices();

  if (!supported) return <Text>The system picks the microphone.</Text>;
  return (
    <View>
      {audioInputs.map((device) => (
        <Text key={device.deviceId}>{labelsAvailable ? device.label : 'Microphone'}</Text>
      ))}
    </View>
  );
}
```

Returns `{ devices, audioInputs, audioOutputs, videoInputs, labelsAvailable, supported,
refresh }`. On native, choose the camera with `CameraView`'s `facing` prop and let the OS
route audio.

### WebRTC link quality — `useLinkStats`

Samples throughput, resolution and round trip of a WebRTC connection while it is
`"connected"`. Full reference in [WebRTC](webrtc.md#uselinkstats).

### Streaming AI chat — `useAIChatStream`

Drives the `AIChat` component from any streaming source. Full reference in
[Chat and AI](../components/chat.md#with-useaichatstream).

### Notification inbox — `useNotificationInbox`

Local state of received notifications (newest first, deduplicated, with a limit). The
`onChange` (where you persist the list) is read through a ref: passing an inline arrow keeps
`add`, `markRead`, `remove` and friends stable, with no *Maximum update depth exceeded* loop
in a `useEffect` that depends on them. Full reference in
[Push](push.md#usenotificationinbox).

## Web hooks that do not exist here

| Web hook | On native |
| --- | --- |
| `useResizeObserver` | the view's `onLayout` |
| `useIntersectionObserver` | `FlatList`'s `onViewableItemsChanged` |
| `useScrollLock` | `ScrollView`'s `scrollEnabled` |
| `useScrollOverflow` | `ScrollView`'s `onContentSizeChange` / `onLayout` |
| `useFocusTrap` | the native `Modal` already isolates accessibility focus |
| `useClickOutside` | a backdrop `Pressable` / `Modal` |
| `useHover` | there is no hover on touch screens |
| `useKeyboardShortcut`, `useEventListener` | no global DOM/keyboard events on mobile |
| `useDocumentTitle`, `useFavicon` | the title comes from the Expo Router header |
| `useFullscreen`, `useFullscreenElement` | the app is already full screen; configure it through `StatusBar` |
| `useBeforeInstallPrompt`, `useInstallPrompt`, `useServiceWorkerUpdate` | PWA; to update the app use `expo-updates` |
| `useStorageEstimate`, `useObjectUrl` | browser APIs; on native use file URIs |

Some web hooks live in another subpath on native because they depend on an Expo module:
`useOnline` in `/offline`, `useClipboard` and `useShare` in `/share`, `useGeolocation`
in `/geo`, `useAudio` in `/audio`.

## Recap

- `tempest-react-native-sdk/hooks` ships the web SDK's hooks with the same signatures,
  reimplemented over native APIs (`useWindowDimensions`, `AppState`,
  `AccessibilityInfo`).
- State: `useToggle`, `useDisclosure`, `useCounter`, `useListState`, `useMap`, `useSet`,
  `useQueue`, `usePagination`, `useDraftFilters`, `useClientFilter`.
- Time: `useAsync`, `usePoll`, `useDebounce`, `useThrottle`, `useInterval`,
  `useTimeout`, `useCountdown`, `useTypewriter`.
- Where native has no global event, the hook returns props to spread (`useLongPress`,
  `usePushToTalk`) or the SDK wires it for you (`useIdle` touches come from
  `TempestProvider` and `IdleActivityBoundary`).
- `useLocalStorage` is asynchronous: wait for `hydrated` before deciding what to show.
- The integration hooks (`useEventStream`, `usePixCharge`, `useCamera`,
  `useAIChatStream`, `useNotificationInbox`…) tie the SDK modules to the component
  lifecycle.
