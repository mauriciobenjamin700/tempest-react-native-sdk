# Offline and sync

The `tempest-react-native-sdk/offline` subpath solves two problems every phone app has:
**knowing whether there is a connection** and **not losing what the user did without
one**. 📶

- `createOfflineSync` builds an *offline-first* engine: a durable queue of mutations
  (the *outbox*) delivered in order, followed by a paginated *pull* of server changes.
- `useOfflineSync` and `useSyncStatus` wire that engine to the UI.
- `lastWriteWins` and `higherVersionWins` resolve conflicts inside `applyRemote`.
- `watchNetwork`, `isNetworkStateOnline` and `useOnline` tell whether the server is worth
  trying.
- `OfflineIndicator` is the ready-made "you are offline" bar.
- `StorageFullError` and `isQuotaExceededError` handle a full disk.

```tsx
import { createOfflineSync, useOfflineSync } from 'tempest-react-native-sdk/offline';
```

## Install the peer

```bash
npx expo install expo-network
```

Connectivity comes from `expo-network` (Android, iOS and web). The queue is written by the
SDK's default `StorageAdapter`, AsyncStorage
(`@react-native-async-storage/async-storage`), which is already a required peer of the
package.

!!! info "`expo-network` is optional"
    `/offline` does not import `expo-network` at module top level: it is loaded on the first
    network read (`watchNetwork`, `useOnline`, the engine's default `isOnline`). Without it
    the device always counts as online, nothing fires when the network returns, and a
    development build warns once. To do without the peer, pass `isOnline` to
    `createOfflineSync` and `flushOnOnline: false` to `useOfflineSync`.

!!! note "Expo Go or development build"
    `expo-network` is an Expo SDK module and needs no config plugin. If the Expo Go of your
    version does not ship it, make a *development build*
    (`npx expo run:android|ios` or `npx eas-cli@latest build --profile development`).

## The engine: `createOfflineSync`

Create **one engine per collection**, outside any component (in a module), and reuse it
across the app. It takes how to deliver each mutation and, optionally, how to pull server
changes:

```tsx title="src/sync/todos.ts"
import { createOfflineSync, type OutboxEntry } from 'tempest-react-native-sdk/offline';

export interface TodoPayload {
  id: string;
  title: string;
  done: boolean;
  updatedAt: string;
}

const API = 'https://api.example.com';

async function deliver(entry: OutboxEntry<TodoPayload>): Promise<void> {
  const url = `${API}/todos/${entry.recordId}`;
  const method = entry.op === 'create' ? 'PUT' : entry.op === 'update' ? 'PATCH' : 'DELETE';
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': entry.id },
    body: entry.payload ? JSON.stringify(entry.payload) : undefined,
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
}

export const todoSync = createOfflineSync<TodoPayload, TodoPayload>({
  databaseName: 'todos',
  deliver,
  pullPage: async (since, cursor) => {
    const params = new URLSearchParams();
    if (since) params.set('since', since);
    if (cursor) params.set('cursor', cursor);
    const response = await fetch(`${API}/todos/changes?${params.toString()}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as {
      items: TodoPayload[];
      nextCursor: string | null;
      serverTime: string | null;
    };
  },
  applyRemote: async (item) => {
    console.log('apply locally', item.id);
  },
  coalesce: true,
});
```

What happens on every `flush`:

1. If the device is offline, the run is **skipped** (`skipped: true`, phase `"offline"`).
2. The queue is delivered in FIFO order. If `deliver` throws, the entry stays queued with
   `attempts` and `lastError` updated, and **later entries of the same record** wait
   (`deferred`). Other records go on normally.
3. Once the queue is delivered, `pullPage` is called page by page from the *watermark*
   (the last `serverTime`), and every item goes through `applyRemote`.
4. At the end, the new `serverTime` becomes the watermark.

!!! tip "Use `entry.id` as an idempotency key"
    A delivery can reach the server and its response get lost on the way back. The entry
    then stays queued and is sent again. Sending `entry.id` in an `Idempotency-Key`
    header lets the backend drop the repeat.

### Options (`OfflineSyncConfig`)

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `databaseName` | `string` | — | Namespace of the queue in storage. Required. |
| `tableName` | `string` | `"outbox"` | Queue name inside the namespace. The key is `"<databaseName>:<tableName>"`. |
| `deliver` | `(entry) => Promise<void>` | — | Sends one entry. Throw to keep it queued. Required. |
| `pullPage` | `(since, cursor) => Promise<PullPage>` | — | Fetches one page of server changes. Omit for push-only sync. |
| `applyRemote` | `(item) => Promise<void>` | — | Applies one pulled item to local storage. |
| `watermark` | `WatermarkStore \| { storageKey }` | `{ storageKey: "<databaseName>:watermark" }` | Where the watermark lives. |
| `storage` | `StorageAdapter` | `createExpoStorage()` | Where the queue and the watermark live. Native addition. |
| `isOnline` | `() => boolean` | last `expo-network` state | Check before each run. |
| `coalesce` | `boolean \| (folded, next) => TPayload` | — | Folds consecutive `update`s of a record into one delivery. |
| `onEntryDelivered` | `(entry) => void \| Promise<void>` | — | Called after each successful delivery. |
| `onEntryFailed` | `(entry, error) => void \| Promise<void>` | — | Called after each failure. |
| `idPrefix` | `string` | `""` | Prefix of generated entry ids. |
| `version` | `number` | — | Accepted for parity with the web; no effect. |

### `coalesce`: fewer requests

With `coalesce: true`, a run of `update`s of the same record (after its `create`, if any)
becomes a single delivery carrying the last `payload`. Pass a function
`(folded, next) => merged` to merge fields instead of replacing them. A `delete` is never
folded. The count shows up in `summary.coalesced`.

### The engine (`OfflineSync`)

| Method | Description |
| --- | --- |
| `enqueue(op, recordId, payload?)` | Writes a mutation to the queue and returns its id. Rejects with `StorageFullError` on a full disk. |
| `flush(trigger?)` | Delivers the queue, then pulls. Concurrent calls get the same promise. Resolves a `SyncRunSummary`. |
| `pendingCount()` / `listPending()` | How many entries, and which, are queued. |
| `clearOutbox()` | Empties the queue (logout). Interrupts a running flush. |
| `resetWatermark()` | Forgets the watermark (account switch). Interrupts a running flush. |
| `getState()` / `subscribe(listener)` | Immutable state snapshot and change subscription. |
| `dispose()` | Stops listening to the network and drops subscribers. |

`SyncRunSummary` carries `trigger`, `succeeded`, `failed`, `deferred`, `durationMs`,
`skipped`, `lastError` and, when relevant, `interrupted` and `coalesced`.

!!! info "Difference from the web"
    In `tempest-react-sdk` the queue lives in IndexedDB. Here it is JSON in a
    `StorageAdapter` (AsyncStorage by default), connectivity comes from `expo-network` and
    `pullPage` is optional. Per-user ownership (`getPrincipal`, `foreignEntries`),
    cross-tab locking and attachments **do not exist** on native: one app process owns the
    queue. That is why `held`, `uploadedBytes`, `totalBytes` and `pendingBytes` are always
    `0`.

!!! warning "Without AsyncStorage the queue is memory only"
    If the AsyncStorage native module is not available (an old build, a runtime without
    it), `createExpoStorage()` falls back to in-memory storage with a `console.warn`, and
    the queue is gone when the app closes. In that case `state.persisted` is `false`: show
    a warning on screen when it is `false` instead of hunting for the `console.warn`.

!!! warning "Storage that fails to read"
    If storage fails to read the queue, it is **not** wiped: the state goes to
    `phase: "error"` with `lastError`, `enqueue`/`pendingCount`/`listPending` reject, and
    the next call retries the read. Only a queue that is not valid JSON is discarded.

### `state.persisted` and `StorageAdapter.persistent`

`state.persisted` tells whether the queue survives an app restart. It comes from the
optional `persistent` flag of the `StorageAdapter` you passed as `storage`:

| Adapter | `persistent` | `state.persisted` |
| --- | --- | --- |
| `createExpoStorage()` with AsyncStorage | `true` | `true` |
| `createExpoStorage()` without the native module (in-memory fallback) | `false` | `false` |
| `createMemoryStorage()` | `false` | `false` |
| Your own adapter without the flag | omitted | `true` (omitted = persistent) |

In your own adapter that only keeps data in memory, declare `persistent: false` so the state
does not lie.

## On screen: `useOfflineSync`

The hook subscribes to the engine and can trigger `flush` on its own: on mount, when the
connection returns, and on an interval.

```tsx title="src/app/todos.tsx"
import { Alert, View } from 'react-native';

import { StorageFullError, useOfflineSync } from 'tempest-react-native-sdk/offline';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

import { todoSync } from '../sync/todos';

export default function TodoSyncScreen() {
  const sync = useOfflineSync(todoSync, { flushOnMount: true, intervalMs: 60_000 });

  async function addTodo() {
    const id = `todo-${Date.now()}`;
    try {
      await sync.enqueue('create', id, {
        id,
        title: 'Buy bread',
        done: false,
        updatedAt: new Date().toISOString(),
      });
      void sync.flush('after-mutation');
    } catch (error) {
      if (error instanceof StorageFullError) {
        Alert.alert('Storage full', 'Sync before going on.');
        return;
      }
      throw error;
    }
  }

  return (
    <View>
      <ThemedText>
        {sync.syncing ? 'Syncing…' : `${sync.pending} change(s) queued`}
      </ThemedText>
      {sync.lastError ? <ThemedText>Error: {sync.lastError}</ThemedText> : null}
      <Button label="New task" onPress={() => void addTodo()} />
      <Button label="Sync now" variant="secondary" onPress={() => void sync.flush()} />
    </View>
  );
}
```

The `StorageFullError` message is PT-BR ("O armazenamento do dispositivo está cheio.").
It has `code: 'storageFull'`, and the sentence in pt-BR and English is at the catalog's
`tempest.storageFull.message` key: `t('tempest.storageFull.message')` shows it in the
app's language.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `flushOnMount` | `boolean` | `false` | `flush("boot")` on mount. |
| `flushOnOnline` | `boolean` | `true` | `flush("online-event")` when the connection returns (via `expo-network`). |
| `intervalMs` | `number` | `0` | Periodic `flush("interval")`. `0` turns it off. |

It returns the `SyncState` (`phase`, `pending`, `lastSummary`, `lastError`,
`lastSyncedAt`, `persisted`...) plus `syncing`, `enqueue` and `flush`.

!!! tip "Mount the hook once"
    Every `useOfflineSync` with `flushOnOnline` opens its own network listener. Use it on
    the screen (or layout) that drives sync and, elsewhere, only `useSyncStatus`.

## Indicator: `useSyncStatus`

A badge or icon only needs the read-only version, which collapses the state into one tone
in this priority: `syncing` → `offline` → `error` → `pending` → `idle`.

```tsx
import { useSyncStatus } from 'tempest-react-native-sdk/offline';
import { Badge, type BadgeVariant } from 'tempest-react-native-sdk/ui';

import { todoSync } from '../sync/todos';

const TONE: Record<string, BadgeVariant> = {
  idle: 'success',
  syncing: 'primary',
  pending: 'warning',
  offline: 'neutral',
  error: 'danger',
};

export function SyncBadge() {
  const status = useSyncStatus(todoSync);
  const label =
    status.tone === 'pending' ? `${status.pending} pending` : status.tone;
  return <Badge label={label} variant={TONE[status.tone]} />;
}
```

`SyncStatus` has `tone`, `pending`, `held`, `syncing`, `offline` and `lastError`.

## Conflicts: `lastWriteWins` and `higherVersionWins`

Both take the local record (or `undefined` when it is new), the remote one and a function
that reads the comparison field, and return the winner. **Ties go to the remote**: the
server is the authority.

```tsx
import { createOfflineSync, lastWriteWins } from 'tempest-react-native-sdk/offline';

interface Note {
  id: string;
  body: string;
  updatedAt: string;
}

const notes = new Map<string, Note>();

export const noteSync = createOfflineSync<Note, Note>({
  databaseName: 'notes',
  deliver: async () => undefined,
  pullPage: async () => ({ items: [], nextCursor: null, serverTime: null }),
  applyRemote: async (remote) => {
    const local = notes.get(remote.id);
    notes.set(remote.id, lastWriteWins(local, remote, (note) => note.updatedAt));
  },
});
```

`lastWriteWins` accepts epoch ms, an ISO string or a `Date` (an invalid string counts as
`0`). When the backend has a version counter, prefer `higherVersionWins`, which does not
depend on clocks:

```tsx
import { higherVersionWins } from 'tempest-react-native-sdk/offline';

interface Order {
  id: string;
  status: string;
  version: number;
}

const local: Order = { id: 'o-1', status: 'paid', version: 3 };
const remote: Order = { id: 'o-1', status: 'shipped', version: 4 };

export const winner = higherVersionWins(local, remote, (order) => order.version);
```

!!! warning "The phone's clock"
    `lastWriteWins` compares clocks. A device clock can be wrong; if the local `updatedAt`
    is generated on the phone, a device running ahead always "wins". Stamp the time on the
    server or use a version.

## Logout and account switch

```tsx
import { todoSync } from '../sync/todos';

export async function logout(): Promise<void> {
  await todoSync.clearOutbox();
  todoSync.resetWatermark();
}
```

`clearOutbox` joins the same write chain as every save, so an older save still in flight
cannot bring the queue back after logout.

## Tests: in-memory storage

Pass `storage` and `isOnline` to isolate the engine in a test (with
`createMemoryStorage()`, `state.persisted` is `false`):

```tsx
import { createMemoryStorage } from 'tempest-react-native-sdk';
import { createOfflineSync } from 'tempest-react-native-sdk/offline';

export const testSync = createOfflineSync<{ title: string }>({
  databaseName: 'test',
  storage: createMemoryStorage(),
  isOnline: () => true,
  deliver: async () => undefined,
});
```

## Full disk: `StorageFullError` and `isQuotaExceededError`

`enqueue` rejects with `StorageFullError` when the device refuses the write for lack of
space (the original error is kept in `cause`). Use `instanceof`, as in the
`useOfflineSync` example.

`isQuotaExceededError(error)` is for your own writes: it recognises the browser names
(`QuotaExceededError`) and the native messages (`SQLITE_FULL`, "disk is full", "No space
left on device"), also inside `cause`, `inner` or `failures`.

```tsx
import { isQuotaExceededError } from 'tempest-react-native-sdk/offline';

export async function saveDraft(write: () => Promise<void>): Promise<boolean> {
  try {
    await write();
    return true;
  } catch (error) {
    if (isQuotaExceededError(error)) return false;
    throw error;
  }
}
```

## Connectivity

### `watchNetwork` and `isNetworkStateOnline`

`watchNetwork(onOnline?)` follows the network with `expo-network` and calls `onOnline` on
every offline → online transition, the counterpart of the browser's `online` event.
Remember to call `dispose()`.

```tsx
import { useEffect } from 'react';

import { watchNetwork } from 'tempest-react-native-sdk/offline';

export function useReconnectLogger() {
  useEffect(() => {
    const watcher = watchNetwork(() => console.log('Back online'));
    console.log('online now?', watcher.isOnline());
    return () => watcher.dispose();
  }, []);
}
```

`isOnline()` starts `true` until the first reading arrives. `isNetworkStateOnline(state)`
applies the same rule to an `expo-network` `NetworkState`: connected and not
`isInternetReachable === false` (`undefined` means "not checked yet" and counts as
online).

### `useOnline`

A hook that re-renders when connectivity changes. With `pingUrl` it also sends a periodic
`HEAD` and only returns `true` when the server answered: handy on Wi-Fi behind a captive
portal.

```tsx
import { useOnline } from 'tempest-react-native-sdk/offline';
import { Button } from 'tempest-react-native-sdk/ui';

export function SendButton({ onSend }: { onSend: () => void }) {
  const online = useOnline({ pingUrl: 'https://api.example.com/health', intervalMs: 15_000 });
  return <Button label={online ? 'Send' : 'No connection'} disabled={!online} onPress={onSend} />;
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `pingUrl` | `string` | — | URL probed with `HEAD`. Without it, only the `expo-network` state. |
| `intervalMs` | `number` | `30000` | Interval between probes. |
| `timeoutMs` | `number` | `5000` | Aborts the probe and counts it as offline. |

The probe also runs on every network change and whenever the app returns to the
foreground (the native counterpart of `visibilitychange`).

!!! info "Difference from the web"
    On the web `useOnline` reads `navigator.onLine`. Here it reads `expo-network`; Android
    validates internet access (`isInternetReachable`), iOS does not always report that
    field.

## `OfflineIndicator`

A ready-made bar that shows while the device is offline and flashes a confirmation when
the connection returns. It is `position: absolute` in its parent, so mount it **at the
root** of the screen or layout:

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';
import { View } from 'react-native';

import { OfflineIndicator } from 'tempest-react-native-sdk/offline';

export default function RootLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Stack />
      <OfflineIndicator position="top" onlineFlashMs={2000} />
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `position` | `'top' \| 'bottom'` | `'bottom'` | Where to pin the bar (respects the safe area). |
| `offlineLabel` | `ReactNode` | `tempest.offline.offline` ("You're offline. Changes will sync when you reconnect.") | Offline message. |
| `onlineLabel` | `ReactNode` | `tempest.offline.online` ("Connection restored.") | Message on reconnection. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels. |
| `onlineFlashMs` | `number` | `3000` | How long the reconnection notice stays. `0` turns it off. |
| `children` | `ReactNode` | — | Replaces the whole body (icon and text). |
| `style` | `StyleProp<ViewStyle>` | — | Bar style. |

It also takes the remaining `ViewProps` (`testID`, for example).

!!! note "Accessibility"
    The component keeps a `role="status"` region with `aria-live="polite"` even while
    online, so the screen reader announces the change. On iOS it also calls
    `AccessibilityInfo.announceForAccessibility`.

!!! info "Difference from the web"
    `locale` is a native addition. The default texts come from the `I18nProvider` catalog
    (`tempest.offline.*`); `offlineLabel` and `onlineLabel` win. See
    [i18n](../modules/i18n.md#how-sdk-components-pick-their-language).

## Recap

- One `createOfflineSync` per collection, created outside components; `deliver` throws to
  keep the entry queued.
- `useOfflineSync` drives sync; `useSyncStatus` only displays it.
- `state.persisted` comes from `StorageAdapter.persistent`: `false` when the queue only
  lives in memory (`createMemoryStorage()` or the `createExpoStorage()` fallback).
- Conflicts: `higherVersionWins` when there is a version, `lastWriteWins` with a server
  timestamp.
- `StorageFullError` from `enqueue`; `isQuotaExceededError` for your own writes.
- `useOnline` / `watchNetwork` for connectivity, and `OfflineIndicator` at the screen root.
- SDK preferences and storage: see the [Preferences and storage](../tutorial/preferences.md)
  tutorial.
