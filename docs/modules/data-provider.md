# Data Provider (CRUD)

`tempest-react-native-sdk/data` é uma camada de CRUD no estilo Refine/react-admin, ligada
às convenções de paginação e de rotas do `tempest-fastapi-sdk`. Em vez de escrever um
`queryFn` e uma mutation para cada lista, detalhe, criação, edição e exclusão, você nomeia
o **recurso** (`'posts'`, `'users'`) e o SDK monta a URL, serializa paginação, ordenação e
filtros, e invalida o cache certo quando a escrita dá certo.

```tsx
import { createDataProvider, TempestDataProvider, useList } from 'tempest-react-native-sdk/data';
```

O `/data` não tem peer dependency própria; ele se apoia no [`/http`](http.md) (que pede
`expo-crypto`) e no [`/query`](query.md).

!!! tip "Antes, o básico"
    O tutorial [Dados com /http e /query](../tutorial/data.md) mostra o `useQuery` e o
    `useMutation` escritos à mão. Esta página é o atalho para quando o backend segue o
    padrão `/{recurso}` e `/{recurso}/{id}`.

## Quando usar

- Telas de CRUD: lista paginada, detalhe, formulário de criar/editar, botão de excluir.
- Backend com paginação offset (`page`, `size`, `order_by`, `ascending`) e rotas
  `/{recurso}` e `/{recurso}/{id}`.
- Quando você quer cache e invalidação sem escrever `queryKey` e `invalidateQueries` em
  cada tela.

Para o que não é CRUD de recurso (RPC, agregações, rotas próprias), use o
[`createApiClient`](http.md) direto.

## `createDataProvider`

Crie o provider uma vez, a partir do seu `ApiClient`:

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
import { createDataProvider } from 'tempest-react-native-sdk/data';

export const api = createApiClient({ baseURL: 'https://api.exemplo.com', prefix: '/api' });

export const dataProvider = createDataProvider(api);

export const customProvider = createDataProvider(api, {
  sizeParam: 'page_size',
  sortOrderAsBoolean: false,
  sortOrderParam: 'order',
  updateMethod: 'put',
  buildPath: (resource, id) => (id == null ? `/v2/${resource}/` : `/v2/${resource}/${id}/`),
});
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `pageParam` | `string` | `'page'` | Nome do parâmetro de página. |
| `sizeParam` | `string` | `'size'` | Nome do parâmetro de tamanho. |
| `sortFieldParam` | `string` | `'order_by'` | Nome do parâmetro do campo de ordenação. |
| `sortOrderParam` | `string` | `'ascending'` | Nome do parâmetro da direção. |
| `sortOrderAsBoolean` | `boolean` | `true` | `true` envia a direção como booleano (`true` = asc); `false` envia `'asc'`/`'desc'`. |
| `updateMethod` | `'patch' \| 'put'` | `'patch'` | Verbo do `update`. |
| `buildPath` | `(resource, id?) => string` | `/${resource}` e `/${resource}/${id}` | Monta o caminho. O `id` já chega codificado. |

### Como cada chamada vira uma requisição

| Método do provider | Requisição |
| --- | --- |
| `getList('posts', params)` | `GET /posts?page=&size=&order_by=&ascending=&...filtros` |
| `getOne('posts', id)` | `GET /posts/{id}` |
| `getMany('posts', ids)` | Um `getOne` por id, em paralelo (`Promise.all`: a primeira falha rejeita tudo). |
| `create('posts', data)` | `POST /posts` |
| `update('posts', id, data)` | `PATCH /posts/{id}` (ou `PUT` com `updateMethod: 'put'`) |
| `deleteOne('posts', id)` | `DELETE /posts/{id}` |
| `deleteMany('posts', ids)` | Um `DELETE` por id, em paralelo, cada um com o próprio resultado. |

O `getList` recebe `GetListParams`:

| Campo | Tipo | Vira |
| --- | --- | --- |
| `pagination` | `{ page?, pageSize? }` | `pageParam` e `sizeParam`. |
| `sort` | `{ field, order? }` | `sortFieldParam` e `sortOrderParam` (`order` padrão `'asc'`). |
| `filters` | `DataFilters` (`Record<string, string \| number \| boolean \| null \| undefined>`) | Um parâmetro de query por chave; `null`/`undefined` são omitidos. |

E devolve um `OffsetPage<T>` (`items`, `total`, `page`, `pages`) — o envelope do
[`/query`](query.md#paginacao).

### O `id` nunca sai do próprio segmento: `encodeIdSegment`

Todo `id` passa por `encodeIdSegment` antes de chegar ao `buildPath`. Um `id` vindo de
fora do app (um deep link, um parâmetro de rota) com `'../admin'` ou `'7?role=admin'` não
consegue mudar o caminho nem injetar query string. Valores que resolveriam como segmento
de ponto (`''`, `'.'`, `'..'`) e `null` lançam `TypeError`.

Use a mesma função quando montar um caminho à mão:

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
import { encodeIdSegment, useDataProvider, type DataProvider } from 'tempest-react-native-sdk/data';

const api = createApiClient({ baseURL: 'https://api.exemplo.com', prefix: '/api' });

type Post = { id: number; title: string; published: boolean };

export function usePublish() {
  const provider: DataProvider = useDataProvider();
  return (id: number) =>
    api.post<Post>(`/posts/${encodeIdSegment(id)}/publish`).then(() => provider.getOne<Post>('posts', id));
}
```

!!! info "Diferença do web: onde mora o `encodeIdSegment`"
    No web ele é exportado junto do cliente HTTP. No nativo, importe de
    `tempest-react-native-sdk/data`.

### Um provider próprio

`DataProvider` é uma interface: qualquer objeto com `getList`, `getOne`, `getMany`,
`create`, `update` e `deleteOne` (e, opcional, `deleteMany`) serve — um backend GraphQL,
um mock de teste, um banco local. Sem `deleteMany`, o `useDeleteMany` exclui um por um.
O resultado de `deleteMany` é um `DeleteManyResult<T>`: `{ deleted: { id, data }[],
failed: { id, error }[] }`.

## Provider na árvore

Monte o `TempestDataProvider` **dentro** de um `QueryProvider` (o `AppProviders` já monta
um):

```tsx
import type { ReactNode } from 'react';

import { createApiClient } from 'tempest-react-native-sdk/http';
import { QueryProvider } from 'tempest-react-native-sdk/query';
import { createDataProvider, TempestDataProvider } from 'tempest-react-native-sdk/data';

const dataProvider = createDataProvider(createApiClient({ baseURL: 'https://api.exemplo.com' }));

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <TempestDataProvider provider={dataProvider}>{children}</TempestDataProvider>
    </QueryProvider>
  );
}
```

`useDataProvider()` lê o provider mais próximo e lança `Error` fora de um
`TempestDataProvider`.

## Os hooks de recurso

| Hook | Assinatura | Invalida no sucesso |
| --- | --- | --- |
| `useList<T>` | `(resource, params?, options?)` → `UseQueryResult<OffsetPage<T>>` | — |
| `useOne<T>` | `(resource, id, options?)` → `UseQueryResult<T>` | — |
| `useCreate<T>` | `(resource, options?)` → mutation com `variables: unknown` | listas do recurso |
| `useUpdate<T>` | `(resource, options?)` → mutation com `variables: { id, data }` | listas + o registro |
| `useDelete<T>` | `(resource, options?)` → mutation com `variables: id` | listas do recurso; **remove** o registro do cache |
| `useDeleteMany<T>` | `(resource, options?)` → mutation com `variables: id[]` | listas do recurso; **remove** cada registro excluído do cache |

Os `options` de `useList`/`useOne` são os do [`useQuery`](query.md#usequery) (sem
`queryKey` e `queryFn`); os das mutations são os do [`useMutation`](query.md#usemutation)
(sem `mutationFn`). O seu `onSuccess` roda logo depois de a invalidação ser disparada.

### Lista e exclusão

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

  if (posts.isPending) return <Text>Carregando...</Text>;

  return (
    <View>
      {posts.data?.items.map((post) => (
        <View key={post.id}>
          <Text>{post.title}</Text>
          <Button title="Excluir" onPress={() => remove.mutate(post.id)} />
        </View>
      ))}
      <Button
        title="Próxima"
        onPress={() => setPage((p) => p + 1)}
        disabled={page >= (posts.data?.pages ?? 1)}
      />
    </View>
  );
}
```

!!! tip "Lista infinita"
    `useList` é paginação numerada. Para rolagem infinita numa `FlatList`, use o
    [`useCursorQuery`](query.md#usecursorquery) com o `createApiClient`.

### Detalhe, criação e edição

`useOne` fica desligado enquanto o `id` for `null`/`undefined` — o caso da tela que serve
para criar e editar:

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
      <Text>{post.data?.title ?? 'Novo post'}</Text>
      <Button title="Salvar" onPress={() => save('Título')} disabled={create.isPending || update.isPending} />
    </View>
  );
}
```

### Excluir tira o registro do cache

No sucesso, `useDelete` remove a chave `oneQueryKey(resource, id)` do cache (além de
invalidar as listas), e `useDeleteMany` faz o mesmo para cada id em `deleted`. Os ids em
`failed` continuam no cache como estavam. Nenhuma tela lê de volta um registro excluído
como se ainda existisse.

!!! info "Um `useOne` montado do registro excluído busca de novo e mostra o erro"
    Se a tela de detalhe daquele id ainda está montada (e o `useOne` dela habilitado), o
    `useOne` busca o registro de novo e assume a resposta do servidor: tipicamente um `404`,
    que chega como `status: 'error'`, `error` preenchido e `data` `undefined`. A tela não
    fica presa em "Carregando...". Um `useOne` com `enabled: false` só fica vazio, sem
    request. Trate o erro na própria tela ou saia dela no `onSuccess`, o que preferir:

```tsx
import { router } from 'expo-router';
import { Button, Text, View } from 'react-native';

import { useDelete, useOne } from 'tempest-react-native-sdk/data';

type Post = { id: number; title: string };

export function PostDetail({ id }: { id: number }) {
  const post = useOne<Post>('posts', id);
  const remove = useDelete<Post>('posts', { onSuccess: () => router.back() });

  if (post.isError) return <Text>Este post não existe mais.</Text>;
  if (post.isPending) return <Text>Carregando...</Text>;

  return (
    <View>
      <Text>{post.data?.title}</Text>
      <Button title="Excluir" onPress={() => remove.mutate(id)} disabled={remove.isPending} />
    </View>
  );
}
```

### Excluir uma seleção: `useDeleteMany`

Uma falha não derruba as outras: o resultado separa o que foi excluído do que falhou.

```tsx
import { Button } from 'react-native';

import { useDeleteMany } from 'tempest-react-native-sdk/data';

type Post = { id: number; title: string };

export function BulkDelete({ ids }: { ids: number[] }) {
  const removeMany = useDeleteMany<Post>('posts', {
    onSuccess: ({ deleted, failed }) => {
      console.log(`${deleted.length} excluídos, ${failed.length} falharam`);
    },
  });
  return <Button title={`Excluir ${ids.length}`} onPress={() => removeMany.mutate(ids)} />;
}
```

!!! note "Sucesso parcial é sucesso"
    A mutation só rejeita se o próprio `deleteMany` lançar. Com falhas por id, ela resolve
    e o `onSuccess` recebe `failed` preenchido — mostre isso para a pessoa.

### As chaves de cache, quando você precisa delas

`listQueryKey(resource, params?)` é `['data', resource, 'list', params]` (sem `params`, o
prefixo de todas as listas do recurso) e `oneQueryKey(resource, id)` é
`['data', resource, 'one', id]`. Use para invalidar ou ler à mão:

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

## Recapitulando

- `createDataProvider(api, options?)` traduz recurso + paginação + ordenação + filtros em
  requisições no padrão do `tempest-fastapi-sdk`; `buildPath` e os nomes de parâmetro são
  configuráveis.
- Todo `id` passa por `encodeIdSegment` (no nativo, exportado pelo `/data`).
- `TempestDataProvider` vai dentro do `QueryProvider`.
- `useList`/`useOne` leem; `useCreate`/`useUpdate`/`useDelete`/`useDeleteMany` escrevem e
  invalidam as listas (e o registro, no `useUpdate`).
- `useDelete`/`useDeleteMany` removem do cache o `oneQueryKey` de cada registro excluído;
  um `useOne` ainda montado dele busca de novo e mostra o erro do servidor (`404`).
- `listQueryKey`/`oneQueryKey` para mexer no cache à mão.
