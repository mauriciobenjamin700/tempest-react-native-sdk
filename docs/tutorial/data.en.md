# Data with /http and /query

Tasks live only in the screen's memory. On this page they start coming from an **API**:
you create an HTTP client with `tempest-react-native-sdk/http` and cache the responses
with `tempest-react-native-sdk/query`. 🌐

Both have the same API as the web `tempest-react-sdk`, so the data code can be almost the
same on both platforms.

## Install the `/http` peer

```bash
npx expo install expo-crypto
```

`/query` needs nothing: the query client is the SDK's own, with no external dependency.

## The data layer

We will use [JSONPlaceholder](https://jsonplaceholder.typicode.com), a public test API.
Create `src/api/todos.ts`:

```ts title="src/api/todos.ts"
import { createApiClient } from 'tempest-react-native-sdk/http';
import {
  createQueryKeys,
  useMutation,
  useQuery,
  useQueryClient,
} from 'tempest-react-native-sdk/query';

export type Todo = { id: number; title: string; completed: boolean };
export type NewTodo = { title: string };

export const api = createApiClient({ baseURL: 'https://jsonplaceholder.typicode.com' });

export const todoKeys = createQueryKeys('todos', { list: ['list'] });

export function useTodos() {
  return useQuery({
    queryKey: todoKeys.list,
    queryFn: ({ signal }) => api.get<Todo[]>('/todos', { params: { _limit: 10 }, signal }),
  });
}

export function useCreateTodo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewTodo) =>
      api.post<Todo>('/todos', { body: { ...input, completed: false } }),
    onSuccess: (created) => {
      const todo = { ...created, id: Date.now() };
      queryClient.setQueryData<Todo[]>(todoKeys.list, (current) => [todo, ...(current ?? [])]);
    },
  });
}
```

Piece by piece:

`createApiClient({ baseURL })`
:   Creates the client. The methods are `get`, `post`, `put`, `patch`, `delete` and
    `upload`, all typed with a generic (`api.get<Todo[]>(...)`). The body goes in
    `{ body }` and is serialized as JSON; `params` becomes the query string. Failures
    become a `TempestApiError` with `status`, `detail` and, on validation errors, `fields`.

`createQueryKeys('todos', { list: ['list'] })`
:   A cache key factory. `todoKeys.list` is `['todos', 'list']` and `todoKeys.all` is
    `['todos']`, the prefix of everything for the resource.

`useQuery({ queryKey, queryFn })`
:   Fetches, caches and returns `data`, `isPending`, `isError`, `error`, `refetch`... The
    `queryFn` receives a `signal`: passed to the client, it cancels the request when it is
    no longer needed.

`useMutation({ mutationFn, onSuccess })`
:   For writes. `mutate(variables)` fires it; `isPending` says whether it is in flight.

`queryClient.setQueryData(key, updater)`
:   Updates the cache right away, without waiting for another fetch.

!!! note "Why `setQueryData` and a local id?"
    JSONPlaceholder pretends to save: it always answers `201` with the same `id` and
    stores nothing. That's why the example inserts the task in the cache with a local id.
    With a real API, the usual move is to invalidate and refetch:
    `queryClient.invalidateQueries({ queryKey: todoKeys.all })`.

!!! tip "No provider to mount"
    `AppProviders` already mounted the `QueryProvider` back on the [first page](index.md).
    Query hooks work on any screen.

## The screen consuming the API

```tsx title="src/app/(tabs)/index.tsx"
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useStyles, type AppTheme } from 'tempest-react-native-sdk';
import { describeApiError } from 'tempest-react-native-sdk/http';
import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  ListSection,
  ListTile,
  Spinner,
  ThemedText,
  useToast,
} from 'tempest-react-native-sdk/ui';

import { useCreateTodo, useTodos } from '../../api/todos';

export default function TasksScreen() {
  const styles = useStyles(createStyles);
  const toast = useToast();
  const [title, setTitle] = useState('');
  const todos = useTodos();
  const createTodo = useCreateTodo();

  function addTask() {
    const trimmed = title.trim();
    if (!trimmed) return;
    createTodo.mutate(
      { title: trimmed },
      {
        onSuccess: () => {
          setTitle('');
          toast.success('Task created!');
        },
        onError: (error) => {
          toast.error(describeApiError(error, 'Could not create the task.'));
        },
      }
    );
  }

  return (
    <ScreenLayout edges={['top', 'left', 'right']}>
      <ThemedText type="title">My tasks</ThemedText>

      <Card variant="outlined">
        <View style={styles.form}>
          <Input
            label="New task"
            placeholder="Buy bread"
            value={title}
            onChangeText={setTitle}
            onSubmitEditing={addTask}
            returnKeyType="done"
          />
          <Button
            label={createTodo.isPending ? 'Saving...' : 'Add'}
            onPress={addTask}
            disabled={!title.trim() || createTodo.isPending}
          />
        </View>
      </Card>

      {todos.isPending ? (
        <Spinner size="lg" caption="Loading tasks" />
      ) : todos.isError ? (
        <ErrorState
          title="Something went wrong"
          description={describeApiError(todos.error, 'Could not load the tasks.')}
          retryLabel="Try again"
          onRetry={() => void todos.refetch()}
        />
      ) : (
        <ListSection title={`${todos.data?.length ?? 0} task(s)`}>
          {(todos.data ?? []).map((todo) => (
            <ListTile
              key={todo.id}
              title={todo.title}
              rightSlot={
                <Badge
                  label={todo.completed ? 'Done' : 'Pending'}
                  variant={todo.completed ? 'success' : 'neutral'}
                />
              }
            />
          ))}
        </ListSection>
      )}
    </ScreenLayout>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    form: { gap: theme.spacing.md },
  });
```

What changed:

- The list comes from `useTodos()`. The three states are explicit: loading (`Spinner`),
  error (`ErrorState`, with a retry button) and success (the list).
- `createTodo.mutate(variables, { onSuccess, onError })` takes per-call callbacks: great
  for clearing the field and showing the right toast.
- `describeApiError(error, fallback)` turns any error into a readable message (including
  "offline"), and returns `''` for cancelled requests.

!!! info "Default texts are in Portuguese"
    Components like `ErrorState` and `Spinner` default to PT-BR copy (`"Algo deu errado"`,
    `"Carregando"`). Pass `title`, `description`, `retryLabel` or `label` to localize them,
    as the example does.

??? info "More of `/http`"
    The client also handles the token (`getToken`), refresh with a single replay on `401`
    (`refresh`), retry with backoff (`retry`), timeout, `X-Request-ID` and uploads with
    progress (`uploadWithProgress`) or resumable ones (`createResumableUpload`). See the
    [Reference](../reference/subpaths.md#tempest-react-native-sdkhttp).

??? info "More of `/query`"
    Pagination with `usePaginatedQuery` and `useCursorQuery`, optimistic updates with
    `upsertById`/`removeById`, and `createQueryClient` to set defaults. See the
    [Reference](../reference/subpaths.md#tempest-react-native-sdkquery).

!!! check "Did it work?"
    The list shows the API's first ten tasks. Add one: it shows up on top and a toast
    confirms it. Turn the internet off and reopen the app to see the `ErrorState`.

## Expandable lists and formatters

On mobile, `DataList` replaces columnar tables. Use `renderExpanded` for an expandable
detail panel beneath each item (uncontrolled by default; pass both `expandedKeys` and
`onExpandedChange` to control it) and `formatCell` for declarative numeric formatting:

```tsx
import { useState } from 'react';
import { formatDurationMs } from 'tempest-react-native-sdk/perf';
import { DataList, type DataListKey, formatCell, ThemedText } from 'tempest-react-native-sdk/ui';
import { formatPercent } from 'tempest-react-native-sdk/utils';

const [expandedKeys, setExpandedKeys] = useState<DataListKey[]>(['p1']);

<DataList
  items={orders}
  keyExtractor={(o) => o.id}
  expandedKeys={expandedKeys}
  onExpandedChange={setExpandedKeys}
  renderItem={(o) => `${o.name} · ${String(formatCell(o.latencyMs, 'duration-ms', 'en'))}`}
  renderExpanded={(o) => (
    <ThemedText type="small">
      {`${formatDurationMs(o.latencyMs, { locale: 'en', maxUnit: 'min' })} · ${formatPercent(o.ratio, { locale: 'en' })}`}
    </ThemedText>
  )}
/>
```

!!! tip "Locale-aware `formatDurationMs` and `formatPercent`"
    `formatDurationMs(4321, { locale: 'pt-BR' })` returns `"4,32 s"`; with
    `maxUnit: 'min'`, `180000` becomes `"3 min"`. With no options, output matches the
    legacy format. `formatPercent(value, { locale })` defaults to `"pt-BR"`.

## Recap

- `createApiClient({ baseURL })` creates a typed client; body in `{ body }`.
- `createQueryKeys` organizes keys; `useQuery` fetches and caches.
- `useMutation` writes; `setQueryData` or `invalidateQueries` update the cache.
- `describeApiError` gives the user the right message.

The new task field validates nothing. On the next page it becomes a real form:
[Forms](forms.md). 📝
