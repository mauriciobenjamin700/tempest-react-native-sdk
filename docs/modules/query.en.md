# Query

`tempest-react-native-sdk/query` caches API responses and hands them to screens: it fetches
when data is missing or stale, dedupes identical calls, retries the failures worth
retrying and re-renders whoever reads a key when it changes.

```tsx
import { QueryProvider, useMutation, useQuery } from 'tempest-react-native-sdk/query';
```

`/query` **requires no peer dependency**: the `QueryClient` belongs to the SDK. Only
`refetchOnReconnect` uses the optional peer `expo-network`.

!!! info "Web difference: this is not TanStack Query"
    The web uses `@tanstack/react-query`. The native package implements its own
    `QueryClient`, with the same names (`useQuery`, `useMutation`, `QueryClient`,
    `invalidateQueries`, `setQueryData`…) and the same contract **for the options listed
    on this page**. What is not here does not exist: `useInfiniteQuery` (use
    `useCursorQuery`), `useQueries`, `useSuspenseQuery`, devtools, `networkMode`,
    `useOfflineMutation` and `persistQueryClientOffline`. For an offline write queue, see
    `/offline`.

!!! tip "First time here?"
    The [Data with /http and /query](../tutorial/data.md) tutorial builds a list with
    `useQuery` and `useMutation` end to end.

## Provider

`AppProviders` already mounts a `QueryProvider` by default (its `query` prop tunes or
disables it). Outside it, wrap the tree once:

```tsx
import type { ReactNode } from 'react';

import { QueryProvider, STALE_TIME } from 'tempest-react-native-sdk/query';

export function Root({ children }: { children: ReactNode }) {
  return (
    <QueryProvider defaultOptions={{ queries: { staleTime: STALE_TIME.SHORT } }}>{children}</QueryProvider>
  );
}
```

| Prop | Type | Description |
| --- | --- | --- |
| `children` | `ReactNode` | The tree. |
| `client` | `QueryClient` | A ready-made client (tests, use outside React). |
| `defaultOptions` | `DefaultOptions` | Merged over the SDK defaults when `client` is omitted. |

Defaults applied when you do **not** pass `client`:

| Option | Value |
| --- | --- |
| `staleTime` | 5 min (`STALE_TIME.DEFAULT`) |
| `gcTime` | 30 min (`CACHE_TIME.DEFAULT`) |
| query `retry` | `shouldRetryQuery` (one retry, only for errors that can change on their own) |
| mutation `retry` | `0` |

!!! warning "One `QueryClient` per app"
    Each `QueryProvider` without `client` creates an isolated cache; the client is created
    once per mount. Do not nest two without passing the same `client`.

### `createQueryClient`, `QueryClient` and `QueryClientProvider`

`createQueryClient(defaultOptions?)` creates a client with the SDK defaults. Use it when the
client must exist outside React — for instance, so sign-out can clear the cache:

```tsx
import type { ReactNode } from 'react';

import {
  CACHE_TIME,
  createQueryClient,
  QueryClient,
  QueryClientProvider,
  STALE_TIME,
} from 'tempest-react-native-sdk/query';

export const queryClient = createQueryClient({
  queries: { staleTime: STALE_TIME.LONG, gcTime: CACHE_TIME.LONG },
});

export function RootWithClient({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

export function signOut() {
  queryClient.clear();
}

export const bare = new QueryClient({ defaultOptions: { queries: { retry: false } } });
```

`QueryClientProvider` only publishes an existing client; `QueryProvider` creates one with the
defaults (or uses the `client` you pass). A bare `new QueryClient()` does **not** get the
SDK defaults: without `staleTime` everything is born stale, and the default `retry` is `3`.

`useQueryClient()` reads the nearest client and throws an `Error` outside a provider.

`QueryClient` methods:

| Method | What it does |
| --- | --- |
| `getQueryData(key)` | The cached data, or `undefined`. |
| `getQueryState(key)` | The full state (`QueryState`): `data`, `error`, `status`, `fetchStatus`, `dataUpdatedAt`, `isInvalidated`. |
| `setQueryData(key, updater)` | Writes the data (a value or a function of the current one). |
| `fetchQuery({ queryKey, queryFn, ...})` | Fetches (deduping concurrent calls) and returns the data; serves from cache when fresh. |
| `prefetchQuery(options)` | Same, but never throws. |
| `refetch(key)` | Re-runs the stored `queryFn`, ignoring freshness. |
| `isStale(key, staleTime?)` | Whether the data is stale or invalidated. |
| `invalidateQueries(filters?)` | Marks as stale and refetches the keys with an active `useQuery`; a fetch already in flight for those keys is aborted and restarted. |
| `cancelQueries(filters?)` | Aborts in-flight fetches; the state stays as it was. |
| `removeQueries(filters?)` | Drops the keys from the cache, without refetching. |
| `clear()` | `removeQueries()` over everything — for sign-out. |
| `mount()` / `unmount()` | Wires and unwires `refetchOnAppFocus`/`refetchOnReconnect`. The providers call them for you. |

`filters` (`QueryFilters`) are `{ queryKey?, exact? }`: without `exact`, `queryKey`
matches by prefix.

!!! info "`invalidateQueries` does not join the in-flight fetch"
    If an observed key is already fetching when you invalidate it, that fetch may have
    left **before** the write that prompted the invalidation. So the `QueryClient` aborts
    its `signal` and starts another one: the old answer never lands in the cache as fresh.
    Whoever was awaiting the aborted fetch (a `fetchQuery`, the `useQuery` itself) gets the
    new fetch's result, not an `AbortError` — even when the new one settles first. A key
    with no active `useQuery` is only marked stale; its in-flight fetch carries on.

!!! warning "`clear()` and `removeQueries()` do not refetch"
    A mounted screen that read the key goes back to `pending` and stays there until it
    remounts, its key changes, or something calls `invalidateQueries`/`refetch`. On
    purpose: refetching on its own right after sign-out would fire tokenless requests (and
    a 401 → `onUnauthorized` → sign-out → `clear()` loop) or bring back the previous user's
    data.

### Refetch when returning to the app or reconnecting

Two options refetch the **active** queries (with a mounted, `enabled` `useQuery`) whose
data is stale, on their own:

- `refetchOnAppFocus`: when the app comes back to the foreground (`AppState` turns
  `active`).
- `refetchOnReconnect`: when the device gets its network back. It uses `expo-network`, an
  optional peer loaded only once some query asks for the option:

```bash
npx expo install expo-network
```

Turn them on for the whole client or for a single query:

```tsx
import type { ReactNode } from 'react';
import { Text } from 'react-native';

import { QueryProvider, useQuery } from 'tempest-react-native-sdk/query';

export function Root({ children }: { children: ReactNode }) {
  return (
    <QueryProvider defaultOptions={{ queries: { refetchOnAppFocus: true, refetchOnReconnect: true } }}>
      {children}
    </QueryProvider>
  );
}

export function Balance({ load }: { load: () => Promise<number> }) {
  const balance = useQuery({
    queryKey: ['balance'],
    queryFn: load,
    staleTime: 0,
    refetchOnAppFocus: 'always',
  });
  return <Text>{balance.data ?? '...'}</Text>;
}
```

| Value (`RefetchTrigger`) | What it does |
| --- | --- |
| `true` | Refetches the active query when its data is stale (`staleTime` elapsed or invalidated). |
| `'always'` | Refetches the active query even when its data is fresh. |
| `false` (default) | Does not refetch. |

- The query's option wins over the client's. `refetchOnWindowFocus`, the web name, works as
  an alias of `refetchOnAppFocus` (code copied from the web behaves the same).
- Returning to the app **offline** refetches nothing; reconnecting takes care of it when
  `refetchOnReconnect` is on.
- A fetch already in flight is joined, not restarted.
- The provider wires the events: `QueryProvider` and `QueryClientProvider` call
  `client.mount()` on mount and `client.unmount()` on unmount. A `QueryClient` used outside
  them only listens after you call `mount()`.

The event sources are `focusManager` and `onlineManager`, named as in TanStack Query.
Replace a source with `setEventListener(setup)` or report the state by hand — handy in
tests or with a network probe of your own:

```tsx
import { focusManager, onlineManager } from 'tempest-react-native-sdk/query';

onlineManager.setEventListener((setOnline) => {
  const timer = setInterval(() => {
    fetch('https://api.example.com/health', { method: 'HEAD' }).then(
      () => setOnline(true),
      () => setOnline(false),
    );
  }, 15_000);
  return () => clearInterval(timer);
});

export function simulateReturnToApp(): void {
  focusManager.setFocused(false);
  focusManager.setFocused(true);
}
```

| Member | `focusManager` | `onlineManager` |
| --- | --- | --- |
| Read | `isFocused()` | `isOnline()` |
| Report | `setFocused(boolean)` | `setOnline(boolean)` |
| Replace the source | `setEventListener(setup)` | `setEventListener(setup)` |
| Listen | `subscribe(listener)` | `subscribe(listener)` |
| Default source | `AppState` | `expo-network` (on web, the `online`/`offline` events) |

`setup` (`ManagerEventSetup`) receives the setter and returns the cleanup function. The
source is attached only while someone listens.

!!! info "Web difference"
    In TanStack Query `refetchOnReconnect` is on by default. Here both are **off**: the
    network one depends on a peer the app may not have. Without `expo-network`, turning
    `refetchOnReconnect` on only warns once in development and refetches nothing.

## Time presets

| Constant | Keys | Use |
| --- | --- | --- |
| `STALE_TIME` | `SHORT` (30 s), `DEFAULT` (5 min), `LONG` (30 min), `INFINITE` | How long data counts as fresh. |
| `CACHE_TIME` | `SHORT` (5 min), `DEFAULT` (30 min), `LONG` (1 h) | `gcTime`: how long unobserved data stays cached. |
| `REFETCH_TIME` | `REALTIME` (5 s), `FAST` (30 s), `DEFAULT` (1 min), `SLOW` (5 min) | `refetchInterval`. |

## Typed query keys: `createQueryKeys`

A key factory per resource. Every key starts with the scope, so
`invalidateQueries({ queryKey: keys.all })` hits the whole resource at once:

```tsx
import { createQueryKeys } from 'tempest-react-native-sdk/query';

export const productKeys = createQueryKeys('products', {
  list: (filters: { q?: string }) => ['list', filters],
  detail: (id: number) => ['detail', id],
  featured: ['featured'],
});
```

`productKeys.all` is `['products']`, `productKeys.detail(7)` is `['products', 'detail', 7]`
and `productKeys.featured` is `['products', 'featured']`.

!!! note "`hashKey` and `matchesKey`"
    `hashKey(key)` is the key's stable hash: JSON with object keys sorted, so
    `[{ a: 1, b: 2 }]` and `[{ b: 2, a: 1 }]` hit the same entry. `matchesKey(key, prefix,
    exact?)` is the prefix match `invalidateQueries`, `cancelQueries` and `removeQueries`
    use. Both are exported for custom integrations.

## `useQuery`

Reads a key from the cache, fetches when it is missing or stale, and re-renders on every
change:

```tsx
import { Text } from 'react-native';

import { createApiClient } from 'tempest-react-native-sdk/http';
import { createQueryKeys, REFETCH_TIME, STALE_TIME, useQuery } from 'tempest-react-native-sdk/query';

const api = createApiClient({ baseURL: 'https://api.example.com', prefix: '/api' });

type Product = { id: number; name: string; price: number };

const productKeys = createQueryKeys('products', { detail: (id: number) => ['detail', id] });

export function ProductScreen({ id }: { id: number }) {
  const product = useQuery({
    queryKey: productKeys.detail(id),
    queryFn: ({ signal }) => api.get<Product>(`/products/${id}`, { signal }),
    staleTime: STALE_TIME.SHORT,
    refetchInterval: REFETCH_TIME.FAST,
    select: (data) => data.name,
  });

  if (product.isPending) return <Text>Loading...</Text>;
  if (product.isError) return <Text>{product.error?.message}</Text>;
  return <Text>{product.data}</Text>;
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `queryKey` | `QueryKey` | — (required) | The key (an array). |
| `queryFn` | `(context) => Promise<TData> \| TData` | — (required) | Fetches the data. Receives `{ queryKey, signal }`. |
| `enabled` | `boolean` | `true` | `false` does not fetch (not even through `invalidateQueries`). |
| `select` | `(data) => TSelected` | — | Derives what the screen receives; the cache keeps the full data. |
| `initialData` | `TData` | — | Written to the cache when the key is empty. |
| `placeholderData` | `TData \| (previous) => TData` | — | Shown while the key has no data, without entering the cache. |
| `refetchInterval` | `number \| false` | — | Refetches every N ms while mounted. |
| `staleTime` | `number` | client's | Freshness window. |
| `gcTime` | `number` | client's | Time in cache without readers. |
| `retry` | `RetryValue` | client's | `boolean`, number of retries, or `(failureCount, error) => boolean`. |
| `retryDelay` | `number \| (attempt) => number` | exponential, up to 30 s | Wait between attempts. |
| `refetchOnAppFocus` | `boolean \| 'always'` | the client's (`false`) | Refetches when returning to the app. See [Refetch when returning to the app](#refetch-when-returning-to-the-app-or-reconnecting). |
| `refetchOnReconnect` | `boolean \| 'always'` | the client's (`false`) | Refetches when the network comes back (needs `expo-network`). |

The result (`UseQueryResult`) has `data`, `error`, `status` (`'pending' | 'success' |
'error'`), `fetchStatus` (`'idle' | 'fetching'`), `isPending`, `isLoading` (pending **and**
fetching), `isFetching`, `isSuccess`, `isError`, `isPlaceholderData`, `dataUpdatedAt` and
`refetch()`.

!!! tip "Forward the `signal`"
    The `queryFn`'s `signal` aborts when the fetch is cancelled (`cancelQueries`,
    `removeQueries`, `clear`) or replaced by an `invalidateQueries`. Passed to `api.get`,
    it cancels the HTTP request too.

!!! note "`keepPreviousData`"
    `placeholderData: keepPreviousData` keeps the previous key's data on screen while the
    new one loads — the pagination pattern. `usePaginatedQuery` already does it.

### `shouldRetryQuery`

The default query `retry`: `shouldRetryQuery(failureCount, error)` retries **once**, and
only an error that can succeed the second time: one without the `ApiError` shape (transport
failure) or an `ApiError` whose status passes `isRetriableStatus` (`0`, `408`, `425`, `429`,
`5xx`). A 403 or a 404 fails right away. To go back to retrying any error, pass
`defaultOptions={{ queries: { retry: 1 } }}`.

## `useMutation`

For writes. The cycle is `onMutate` → `mutationFn` → `onSuccess` or `onError` →
`onSettled`, the same as TanStack Query. Whatever `onMutate` returns reaches the other
callbacks as `context` — the place to keep the state needed to undo an optimistic update:

```tsx
import { Button } from 'react-native';

import { createApiClient } from 'tempest-react-native-sdk/http';
import { createQueryKeys, useMutation, useQueryClient } from 'tempest-react-native-sdk/query';

const api = createApiClient({ baseURL: 'https://api.example.com', prefix: '/api' });

type Product = { id: number; name: string; price: number };

const productKeys = createQueryKeys('products', { detail: (id: number) => ['detail', id] });

export function RenameProduct({ id }: { id: number }) {
  const client = useQueryClient();
  const rename = useMutation({
    mutationFn: (name: string) => api.patch<Product>(`/products/${id}`, { body: { name } }),
    onMutate: async (name) => {
      await client.cancelQueries({ queryKey: productKeys.detail(id) });
      const previous = client.getQueryData<Product>(productKeys.detail(id));
      client.setQueryData<Product>(productKeys.detail(id), (current) =>
        current ? { ...current, name } : current
      );
      return { previous };
    },
    onError: (_error, _name, context) => {
      client.setQueryData(productKeys.detail(id), context?.previous);
    },
    onSettled: () => client.invalidateQueries({ queryKey: productKeys.all }),
  });

  return (
    <Button
      title={rename.isPending ? 'Saving...' : 'Rename'}
      onPress={() => rename.mutate('New name', { onSuccess: () => console.log('ok') })}
    />
  );
}
```

| Option | Type | Description |
| --- | --- | --- |
| `mutationFn` | `(variables) => Promise<TData> \| TData` | The write. Required. |
| `onMutate` | `(variables) => TContext` | Runs first; its return becomes `context`. |
| `onSuccess` | `(data, variables, context) => unknown` | After success (awaited). |
| `onError` | `(error, variables, context) => unknown` | After failure (awaited). |
| `onSettled` | `(data, error, variables, context) => unknown` | Always, last. |
| `retry` | `RetryValue` | Default: the client's `defaultOptions.mutations.retry` (`0`). |
| `retryDelay` | `number \| (attempt) => number` | Wait between attempts. |

The result (`UseMutationResult`) has `mutate(variables, callbacks?)`,
`mutateAsync(variables)`, `reset()`, `data`, `error`, `variables`, `status` (`'idle' |
'pending' | 'success' | 'error'`) and the `isIdle`, `isPending`, `isSuccess`, `isError`
booleans.

!!! tip "`mutate` or `mutateAsync`?"
    `mutate` never rejects: the error goes to the callbacks (the hook's and the per-call
    ones, `MutateOptions`). `mutateAsync` returns the promise and rejects with the error —
    use it inside `try/catch`.

!!! tip "`mutate` and `mutateAsync` are stable"
    Both keep their identity across renders and always run the options of the latest
    render (read through a ref). You can put them in a `useEffect` or `useCallback`
    dependency list without firing the effect on every render.

When a hook callback throws, the rule is: a write that already happened does not become a
failed write.

| Who throws | Hook `onError` | Hook `onSettled` | `mutateAsync` | `error` / `status` |
| --- | --- | --- | --- | --- |
| `onSuccess` (after `mutationFn` resolved) | Does **not** run | Runs once | Rejects with the `onSuccess` error | That error / `'error'` |
| `onSettled` (after success) | Does **not** run | Already ran (once) | Rejects with the `onSettled` error | That error / `'error'` |
| `onError` (after `onMutate`/`mutationFn` failed) | Already ran | Runs anyway | Rejects with the `onError` error | That error / `'error'` |

In every case the mutation `error` is **the same** error that rejects `mutateAsync` (the
first one a callback threw; with no callback throwing, the write's error). The **per-call**
`onError` of `mutate` gets that same error, since it only observes the `mutateAsync`
promise.

### Optimistic list updates: `upsertById` and `removeById`

Two updater builders for `setQueryData` over a cached array. `upsertById(idField?)` inserts
the item or merges it over the one with the same id; `removeById(idField?)` drops the one
with the id. `idField` defaults to `'id'`.

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
import {
  createQueryKeys,
  removeById,
  upsertById,
  useMutation,
  useQueryClient,
} from 'tempest-react-native-sdk/query';

const api = createApiClient({ baseURL: 'https://api.example.com', prefix: '/api' });

type Product = { id: number; name: string; price: number };

const productKeys = createQueryKeys('products', { featured: ['featured'] });

export function useSaveProduct() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (product: Product) => api.put<Product>(`/products/${product.id}`, { body: product }),
    onSuccess: (saved) => {
      client.setQueryData(productKeys.featured, (current: Product[] | undefined) =>
        upsertById<Product>()(current, saved)
      );
    },
  });
}

export function useRemoveProduct() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete<void>(`/products/${id}`),
    onSuccess: (_void, id) => {
      client.setQueryData(productKeys.featured, (current: Product[] | undefined) =>
        removeById<Product, Pick<Product, 'id'>>()(current, { id })
      );
    },
  });
}
```

## Pagination

The two envelope shapes `tempest-fastapi-sdk` (and `fastapi-pagination`) return:

| Type | Fields |
| --- | --- |
| `OffsetPage<T>` | `items`, `total`, `page`, `pages`, `size?`, `page_size?` |
| `CursorPage<T>` | `items`, `next_cursor`, `has_more`, `limit` |
| `OffsetParams` | `page?`, `size?`, `page_size?`, `order_by?`, `ascending?` |
| `CursorParams` | `cursor?`, `limit?`, `order_by?`, `ascending?` |

### `usePaginatedQuery`

Offset pagination, keeping the previous page on screen while the next one loads. Changing
`queryKey` goes back to page 1.

```tsx
import { Button, Text, View } from 'react-native';

import { createApiClient } from 'tempest-react-native-sdk/http';
import { usePaginatedQuery, type OffsetPage } from 'tempest-react-native-sdk/query';

const api = createApiClient({ baseURL: 'https://api.example.com', prefix: '/api' });

type Product = { id: number; name: string; price: number };

export function ProductPages() {
  const products = usePaginatedQuery<Product>({
    queryKey: ['products', 'list'],
    queryFn: (params) => api.get<OffsetPage<Product>>('/products', { params }),
    pageSize: 10,
    orderBy: 'name',
    ascending: true,
  });

  return (
    <View>
      {products.items.map((p) => (
        <Text key={p.id}>{p.name}</Text>
      ))}
      <Text>{`Page ${products.pageNumber} of ${products.pageCount} (${products.total})`}</Text>
      <Button title="Previous" onPress={products.prev} disabled={!products.hasPrev} />
      <Button title="Next" onPress={products.next} disabled={!products.hasNext} />
    </View>
  );
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `queryKey` | `QueryKey` | — (required) | Prefix; page and size are appended. |
| `queryFn` | `(params: OffsetParams, context: PageFetchContext) => Promise<OffsetPage<T>>` | — (required) | Receives `page`, the size and, with `orderBy`, `order_by`/`ascending`; the second argument carries the query's `signal`. |
| `initialPage` | `number` | `1` | First page when uncontrolled. |
| `page` / `onPageChange` | `number` / `(page) => void` | — | Controlled mode. |
| `pageSize` | `number` | `20` | Page size. |
| `sizeParam` | `'size' \| 'page_size'` | `'size'` | Name of the size parameter. |
| `orderBy` | `string` | — | Sort field. |
| `ascending` | `boolean` | `false` | Direction. |

It also takes `useQuery`'s options (except `select` and `placeholderData`). The result has
`page` (the envelope), `items`, `pageNumber`, `pageCount`, `total`, `hasNext`, `hasPrev`,
`isLoading`, `isFetching`, `error`, `setPage`, `next`, `prev` and `refetch`.

### `useCursorQuery`

Infinite list by cursor: loads the first batch and `fetchNextPage` appends the next one
while `has_more` holds. Pairs with `FlatList`'s `onEndReached`:

```tsx
import { FlatList, Text } from 'react-native';

import { createApiClient } from 'tempest-react-native-sdk/http';
import { useCursorQuery, type CursorPage } from 'tempest-react-native-sdk/query';

const api = createApiClient({ baseURL: 'https://api.example.com', prefix: '/api' });

type Product = { id: number; name: string };

export function Feed() {
  const feed = useCursorQuery<Product>({
    queryKey: ['feed'],
    queryFn: (params) => api.get<CursorPage<Product>>('/feed', { params }),
    limit: 30,
  });

  return (
    <FlatList
      data={feed.items}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => <Text>{item.name}</Text>}
      onEndReached={feed.fetchNextPage}
      onEndReachedThreshold={0.5}
      refreshing={feed.isLoading}
      onRefresh={feed.refetch}
    />
  );
}
```

Options: `queryKey`, `queryFn` (receives `CursorParams` and `{ signal }`), `limit` (default `20`), `orderBy`,
`ascending` (default `false`), plus `useQuery`'s except `select`, `placeholderData` and
`initialData`. The result has `items` (every batch flattened), `pages`, `hasNextPage`,
`isLoading`, `isFetchingNextPage`, `error`, `fetchNextPage` and `refetch`.

!!! warning "Reloading goes back to the first batch"
    The batches live in the cache under the key. `refetch` and `invalidateQueries` fetch
    only the first batch and replace the whole list.

A `fetchNextPage` still in flight when the cached batches were swapped (a `refetch`, an
`invalidateQueries`, a `setQueryData`) is **dropped**: it would continue a list that no
longer exists, and appending it would bring duplicate items or holes. Just call
`fetchNextPage` again. Unmounting the screen aborts the in-flight batch.

### `PageFetchContext`: the pagination `signal`

The `queryFn` of `usePaginatedQuery` and `useCursorQuery` gets a second argument,
`PageFetchContext` (`{ signal }`). The page parameters stay alone in the first one, so they
go straight into `params`; forward the `signal` to `api.get` and the HTTP request is
cancelled along with it:

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
import { useCursorQuery, type CursorPage, type CursorParams, type PageFetchContext } from 'tempest-react-native-sdk/query';

const api = createApiClient({ baseURL: 'https://api.exemplo.com', prefix: '/api' });

type Product = { id: number; name: string };

function fetchFeed(params: CursorParams, { signal }: PageFetchContext) {
  return api.get<CursorPage<Product>>('/feed', { params, signal });
}

export function useFeed() {
  return useCursorQuery<Product>({ queryKey: ['feed'], queryFn: fetchFeed });
}
```

| Where the `signal` comes from | Aborts when |
| --- | --- |
| `usePaginatedQuery`, and the first batch of `useCursorQuery` | The query's `signal`: `cancelQueries`, `removeQueries`, `clear` or an `invalidateQueries` that restarts the fetch. |
| `fetchNextPage` batches | The screen unmounts. |

### Envelope utilities

```tsx
import { emptyOffsetPage, isCursorPage, isOffsetPage } from 'tempest-react-native-sdk/query';

type Product = { id: number; name: string };

export const placeholder = emptyOffsetPage<Product>(10);

export function guards(body: unknown) {
  if (isOffsetPage<Product>(body)) return body.items;
  if (isCursorPage<Product>(body)) return body.items;
  return [];
}
```

`emptyOffsetPage(pageSize?)` is an empty page (handy for `initialData`); `isOffsetPage` and
`isCursorPage` are type guards for an unknown body.

## Recap

- The native `QueryClient` belongs to the SDK, without `@tanstack/react-query`; the names
  and the option contract on this page match the web.
- `QueryProvider` (already inside `AppProviders`) applies the defaults: 5 min `staleTime`,
  30 min `gcTime`, one retry for recoverable errors only, none for mutations.
- `createQueryKeys` organizes keys; `useQuery` reads, `useMutation` writes,
  `invalidateQueries`/`setQueryData` update.
- `invalidateQueries` aborts and restarts the in-flight fetch of an observed key; whoever
  awaited it gets the new result.
- `mutate`/`mutateAsync` are stable; an error in `onSuccess`/`onSettled` does not call
  `onError` and becomes the `error` that rejects `mutateAsync`.
- `usePaginatedQuery` for numbered pages, `useCursorQuery` for infinite lists; both pass
  `{ signal }` (`PageFetchContext`) as the second argument of `queryFn`.
- `clear()` at sign-out; nothing refetches on its own after it.
- `refetchOnAppFocus` and `refetchOnReconnect` (off by default) refetch the active, stale
  queries when returning to the app and when the network comes back; `focusManager` and
  `onlineManager` are the sources of those events.

Next: ready-made CRUD over this cache, in [Data Provider](data-provider.md).
