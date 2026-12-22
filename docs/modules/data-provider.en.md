# Data Provider (CRUD)

`tempest-react-native-sdk/data` is a Refine/react-admin-style CRUD layer wired to the
pagination and route conventions of `tempest-fastapi-sdk`. Instead of writing a `queryFn`
and a mutation for every list, detail, create, edit and delete, you name the **resource**
(`'posts'`, `'users'`) and the SDK builds the URL, serializes pagination, sorting and
filters, and invalidates the right cache when the write succeeds.

```tsx
import { createDataProvider, TempestDataProvider, useList } from 'tempest-react-native-sdk/data';
```

`/data` has no peer dependency of its own; it builds on [`/http`](http.md) (which needs
`expo-crypto`) and [`/query`](query.md).

!!! tip "Basics first"
    The [Data with /http and /query](../tutorial/data.md) tutorial shows `useQuery` and
    `useMutation` written by hand. This page is the shortcut for when the backend follows
    the `/{resource}` and `/{resource}/{id}` pattern.

## When to use

- CRUD screens: paginated list, detail, create/edit form, delete button.
- A backend with offset pagination (`page`, `size`, `order_by`, `ascending`) and
  `/{resource}` and `/{resource}/{id}` routes.
- When you want caching and invalidation without writing `queryKey` and
  `invalidateQueries` on every screen.

For anything that is not resource CRUD (RPC, aggregations, custom routes), use
[`createApiClient`](http.md) directly.

## `createDataProvider`

Create the provider once, from your `ApiClient`:

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
import { createDataProvider } from 'tempest-react-native-sdk/data';

export const api = createApiClient({ baseURL: 'https://api.example.com', prefix: '/api' });

export const dataProvider = createDataProvider(api);

export const customProvider = createDataProvider(api, {
  sizeParam: 'page_size',
  sortOrderAsBoolean: false,
  sortOrderParam: 'order',
  updateMethod: 'put',
  buildPath: (resource, id) => (id == null ? `/v2/${resource}/` : `/v2/${resource}/${id}/`),
});
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `pageParam` | `string` | `'page'` | Page parameter name. |
| `sizeParam` | `string` | `'size'` | Size parameter name. |
| `sortFieldParam` | `string` | `'order_by'` | Sort field parameter name. |
| `sortOrderParam` | `string` | `'ascending'` | Direction parameter name. |
| `sortOrderAsBoolean` | `boolean` | `true` | `true` sends the direction as a boolean (`true` = asc); `false` sends `'asc'`/`'desc'`. |
| `updateMethod` | `'patch' \| 'put'` | `'patch'` | Verb used by `update`. |
| `buildPath` | `(resource, id?) => string` | `/${resource}` and `/${resource}/${id}` | Builds the path. The `id` arrives already encoded. |

### How each call becomes a request

| Provider method | Request |
| --- | --- |
| `getList('posts', params)` | `GET /posts?page=&size=&order_by=&ascending=&...filters` |
| `getOne('posts', id)` | `GET /posts/{id}` |
| `getMany('posts', ids)` | One `getOne` per id, in parallel (`Promise.all`: the first failure rejects everything). |
| `create('posts', data)` | `POST /posts` |
| `update('posts', id, data)` | `PATCH /posts/{id}` (or `PUT` with `updateMethod: 'put'`) |
| `deleteOne('posts', id)` | `DELETE /posts/{id}` |
| `deleteMany('posts', ids)` | One `DELETE` per id, in parallel, each with its own outcome. |

`getList` takes `GetListParams`:

| Field | Type | Becomes |
| --- | --- | --- |
| `pagination` | `{ page?, pageSize? }` | `pageParam` and `sizeParam`. |
| `sort` | `{ field, order? }` | `sortFieldParam` and `sortOrderParam` (`order` defaults to `'asc'`). |
| `filters` | `DataFilters` (`Record<string, string \| number \| boolean \| null \| undefined>`) | One query parameter per key; `null`/`undefined` are skipped. |

It returns an `OffsetPage<T>` (`items`, `total`, `page`, `pages`) — the
[`/query`](query.md#pagination) envelope.

### The `id` never leaves its own segment: `encodeIdSegment`

Every `id` goes through `encodeIdSegment` before reaching `buildPath`. An `id` coming from
outside the app (a deep link, a route parameter) holding `'../admin'` or `'7?role=admin'`
cannot change the path or inject a query string. Values that would resolve as a dot
segment (`''`, `'.'`, `'..'`) and `null` throw `TypeError`.

Use the same function when building a path by hand:

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
import { encodeIdSegment, useDataProvider, type DataProvider } from 'tempest-react-native-sdk/data';

const api = createApiClient({ baseURL: 'https://api.example.com', prefix: '/api' });

type Post = { id: number; title: string; published: boolean };

export function usePublish() {
  const provider: DataProvider = useDataProvider();
  return (id: number) =>
    api.post<Post>(`/posts/${encodeIdSegment(id)}/publish`).then(() => provider.getOne<Post>('posts', id));
}
```

!!! info "Web difference: where `encodeIdSegment` lives"
    On the web it is exported next to the HTTP client. On native, import it from
    `tempest-react-native-sdk/data`.

### A provider of your own

`DataProvider` is an interface: any object with `getList`, `getOne`, `getMany`, `create`,
`update` and `deleteOne` (and, optionally, `deleteMany`) works — a GraphQL backend, a test
mock, a local database. Without `deleteMany`, `useDeleteMany` deletes one by one. The
`deleteMany` result is a `DeleteManyResult<T>`: `{ deleted: { id, data }[], failed: { id,
error }[] }`.

## Provider in the tree

Mount `TempestDataProvider` **inside** a `QueryProvider` (`AppProviders` already mounts
one):

```tsx
import type { ReactNode } from 'react';

import { createApiClient } from 'tempest-react-native-sdk/http';
import { QueryProvider } from 'tempest-react-native-sdk/query';
import { createDataProvider, TempestDataProvider } from 'tempest-react-native-sdk/data';

const dataProvider = createDataProvider(createApiClient({ baseURL: 'https://api.example.com' }));

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <TempestDataProvider provider={dataProvider}>{children}</TempestDataProvider>
    </QueryProvider>
  );
}
```

`useDataProvider()` reads the nearest provider and throws an `Error` outside a
`TempestDataProvider`.

## Resource hooks

| Hook | Signature | Invalidates on success |
| --- | --- | --- |
| `useList<T>` | `(resource, params?, options?)` → `UseQueryResult<OffsetPage<T>>` | — |
| `useOne<T>` | `(resource, id, options?)` → `UseQueryResult<T>` | — |
| `useCreate<T>` | `(resource, options?)` → mutation with `variables: unknown` | resource lists |
| `useUpdate<T>` | `(resource, options?)` → mutation with `variables: { id, data }` | lists + the record |
| `useDelete<T>` | `(resource, options?)` → mutation with `variables: id` | resource lists; **removes** the record from the cache |
| `useDeleteMany<T>` | `(resource, options?)` → mutation with `variables: id[]` | resource lists; **removes** each deleted record from the cache |

`useList`/`useOne` options are [`useQuery`](query.md#usequery)'s (without `queryKey` and
`queryFn`); the mutations take [`useMutation`](query.md#usemutation)'s (without
`mutationFn`). Your `onSuccess` runs right after the invalidation is fired.

### List and delete

```tsx
import { useState } from 'react';
import { Button, Text, View } from 'react-native';

import { useDelete, useList, type GetListParams } from 'tempest-react-native-sdk/data';

type Post = { id: number; title: string; published: boolean };

export function PostList() {
  const [page, setPage] = useState(1);
  const params: GetListParams = {
    pagination: { page, pageSize: 20 },
    sort: { field: 'created_at', order: 'desc' },
    filters: { published: true },
  };
  const posts = useList<Post>('posts', params);
  const remove = useDelete<Post>('posts');

  if (posts.isPending) return <Text>Loading...</Text>;

  return (
    <View>
      {posts.data?.items.map((post) => (
        <View key={post.id}>
          <Text>{post.title}</Text>
          <Button title="Delete" onPress={() => remove.mutate(post.id)} />
        </View>
      ))}
      <Button
        title="Next"
        onPress={() => setPage((p) => p + 1)}
        disabled={page >= (posts.data?.pages ?? 1)}
      />
    </View>
  );
}
```

!!! tip "Infinite list"
    `useList` is numbered pagination. For infinite scrolling in a `FlatList`, use
    [`useCursorQuery`](query.md#usecursorquery) with `createApiClient`.

### Detail, create and edit

`useOne` stays disabled while `id` is `null`/`undefined` — the case of a screen that both
creates and edits:

```tsx
import { Button, Text, View } from 'react-native';

import { useCreate, useOne, useUpdate } from 'tempest-react-native-sdk/data';

type Post = { id: number; title: string; published: boolean };

export function PostEditor({ id }: { id: number | null }) {
  const post = useOne<Post>('posts', id);
  const create = useCreate<Post>('posts', { onSuccess: (created) => console.log(created.id) });
  const update = useUpdate<Post>('posts');

  function save(title: string) {
    if (id == null) create.mutate({ title, published: false });
    else update.mutate({ id, data: { title } });
  }

  return (
    <View>
      <Text>{post.data?.title ?? 'New post'}</Text>
      <Button title="Save" onPress={() => save('Title')} disabled={create.isPending || update.isPending} />
    </View>
  );
}
```

### Deleting drops the record from the cache

On success, `useDelete` removes the `oneQueryKey(resource, id)` key from the cache (besides
invalidating the lists), and `useDeleteMany` does the same for every id in `deleted`. The
ids in `failed` stay cached as they were. No screen reads a deleted record back as if it
still existed.

!!! info "A mounted `useOne` of the deleted record refetches and shows the error"
    If the detail screen for that id is still mounted (and its `useOne` enabled), the
    `useOne` fetches the record again and takes the server's answer: typically a `404`,
    which arrives as `status: 'error'`, a filled `error` and `data` `undefined`. The screen
    does not get stuck on "Loading...". A `useOne` with `enabled: false` is just emptied,
    with no request. Handle the error on the screen itself or leave it in `onSuccess`,
    whichever you prefer:

```tsx
import { router } from 'expo-router';
import { Button, Text, View } from 'react-native';

import { useDelete, useOne } from 'tempest-react-native-sdk/data';

type Post = { id: number; title: string };

export function PostDetail({ id }: { id: number }) {
  const post = useOne<Post>('posts', id);
  const remove = useDelete<Post>('posts', { onSuccess: () => router.back() });

  if (post.isError) return <Text>This post no longer exists.</Text>;
  if (post.isPending) return <Text>Loading...</Text>;

  return (
    <View>
      <Text>{post.data?.title}</Text>
      <Button title="Delete" onPress={() => remove.mutate(id)} disabled={remove.isPending} />
    </View>
  );
}
```

### Deleting a selection: `useDeleteMany`

One failure does not take the others down: the result splits what was deleted from what
failed.

```tsx
import { Button } from 'react-native';

import { useDeleteMany } from 'tempest-react-native-sdk/data';

type Post = { id: number; title: string };

export function BulkDelete({ ids }: { ids: number[] }) {
  const removeMany = useDeleteMany<Post>('posts', {
    onSuccess: ({ deleted, failed }) => {
      console.log(`${deleted.length} deleted, ${failed.length} failed`);
    },
  });
  return <Button title={`Delete ${ids.length}`} onPress={() => removeMany.mutate(ids)} />;
}
```

!!! note "Partial success is success"
    The mutation only rejects if `deleteMany` itself throws. With per-id failures it
    resolves and `onSuccess` gets a filled `failed` — show that to the person.

### Cache keys, when you need them

`listQueryKey(resource, params?)` is `['data', resource, 'list', params]` (without `params`,
the prefix of every list of the resource) and `oneQueryKey(resource, id)` is
`['data', resource, 'one', id]`. Use them to invalidate or read by hand:

```tsx
import { useQueryClient } from 'tempest-react-native-sdk/query';
import { listQueryKey, oneQueryKey } from 'tempest-react-native-sdk/data';

export function useRefreshPosts() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: listQueryKey('posts') });
    void client.invalidateQueries({ queryKey: oneQueryKey('posts', 42) });
  };
}
```

## Recap

- `createDataProvider(api, options?)` turns resource + pagination + sort + filters into
  requests following `tempest-fastapi-sdk`'s conventions; `buildPath` and parameter names
  are configurable.
- Every `id` goes through `encodeIdSegment` (on native, exported by `/data`).
- `TempestDataProvider` goes inside `QueryProvider`.
- `useList`/`useOne` read; `useCreate`/`useUpdate`/`useDelete`/`useDeleteMany` write and
  invalidate the lists (and the record, for `useUpdate`).
- `useDelete`/`useDeleteMany` drop the `oneQueryKey` of each deleted record from the cache;
  a `useOne` still mounted on it refetches and shows the server's error (`404`).
- `listQueryKey`/`oneQueryKey` to work with the cache by hand.
