# Query

`tempest-react-native-sdk/query` guarda as respostas da API em cache e as entrega para as
telas: busca quando falta ou está velho, deduplica chamadas iguais, repete a falha que vale
a pena repetir e re-renderiza quem lê a chave quando ela muda.

```tsx
import { QueryProvider, useMutation, useQuery } from 'tempest-react-native-sdk/query';
```

O `/query` **não exige peer dependency**: o `QueryClient` é do próprio SDK. Só o
`refetchOnReconnect` usa a peer opcional `expo-network`.

!!! info "Diferença do web: não é o TanStack Query"
    O web usa o `@tanstack/react-query`. O pacote nativo implementa o próprio
    `QueryClient`, com os mesmos nomes (`useQuery`, `useMutation`, `QueryClient`,
    `invalidateQueries`, `setQueryData`…) e o mesmo contrato **para as opções listadas
    nesta página**. O que não está aqui não existe: `useInfiniteQuery` (use
    `useCursorQuery`), `useQueries`, `useSuspenseQuery`, devtools, `networkMode`,
    `useOfflineMutation` e `persistQueryClientOffline`. Para fila de escrita offline, veja o
    `/offline`.

!!! tip "Primeiro contato?"
    O tutorial [Dados com /http e /query](../tutorial/data.md) monta uma lista com
    `useQuery` e `useMutation` de ponta a ponta.

## Provider

O `AppProviders` já monta um `QueryProvider` por padrão (a prop `query` ajusta ou desliga).
Fora dele, envolva a árvore uma vez:

```tsx
import type { ReactNode } from 'react';

import { QueryProvider, STALE_TIME } from 'tempest-react-native-sdk/query';

export function Root({ children }: { children: ReactNode }) {
  return (
    <QueryProvider defaultOptions={{ queries: { staleTime: STALE_TIME.SHORT } }}>{children}</QueryProvider>
  );
}
```

| Prop | Tipo | Descrição |
| --- | --- | --- |
| `children` | `ReactNode` | A árvore. |
| `client` | `QueryClient` | Um client pronto (teste, uso fora do React). |
| `defaultOptions` | `DefaultOptions` | Mesclado sobre os padrões do SDK quando `client` não é passado. |

Os padrões aplicados quando você **não** passa `client`:

| Opção | Valor |
| --- | --- |
| `staleTime` | 5 min (`STALE_TIME.DEFAULT`) |
| `gcTime` | 30 min (`CACHE_TIME.DEFAULT`) |
| `retry` das queries | `shouldRetryQuery` (uma repetição, só para erro que pode mudar sozinho) |
| `retry` das mutations | `0` |

!!! warning "Um `QueryClient` por app"
    Cada `QueryProvider` sem `client` cria um cache isolado; o client é criado uma vez por
    montagem. Não aninhe dois sem passar o mesmo `client`.

### `createQueryClient`, `QueryClient` e `QueryClientProvider`

`createQueryClient(defaultOptions?)` cria o client com os padrões do SDK. Use quando o
client precisa existir fora do React — por exemplo, para o logout limpar o cache:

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

`QueryClientProvider` só publica um client que já existe; `QueryProvider` cria um com os
padrões (ou usa o `client` passado). Um `new QueryClient()` direto **não** leva os padrões
do SDK: sem `staleTime`, tudo nasce velho, e o `retry` padrão é `3`.

`useQueryClient()` lê o client mais próximo e lança `Error` fora de um provider.

Métodos do `QueryClient`:

| Método | O que faz |
| --- | --- |
| `getQueryData(key)` | O dado em cache, ou `undefined`. |
| `getQueryState(key)` | O estado completo (`QueryState`): `data`, `error`, `status`, `fetchStatus`, `dataUpdatedAt`, `isInvalidated`. |
| `setQueryData(key, updater)` | Escreve o dado (valor ou função do atual). |
| `fetchQuery({ queryKey, queryFn, ...})` | Busca (deduplicando chamadas simultâneas) e devolve o dado; serve do cache se estiver fresco. |
| `prefetchQuery(options)` | Igual, mas nunca lança. |
| `refetch(key)` | Roda de novo o `queryFn` guardado, ignorando frescor. |
| `isStale(key, staleTime?)` | Se o dado está velho ou invalidado. |
| `invalidateQueries(filters?)` | Marca como velho e busca de novo as chaves com um `useQuery` ativo; uma busca já em voo nessas chaves é abortada e recomeçada. |
| `cancelQueries(filters?)` | Aborta as buscas em andamento; o estado fica como estava. |
| `removeQueries(filters?)` | Tira as chaves do cache, sem buscar de novo. |
| `clear()` | `removeQueries()` em tudo — para o logout. |
| `mount()` / `unmount()` | Liga e desliga `refetchOnAppFocus`/`refetchOnReconnect`. Os providers chamam sozinhos. |

Os `filters` (`QueryFilters`) são `{ queryKey?, exact? }`: sem `exact`, `queryKey` casa
por prefixo.

!!! info "`invalidateQueries` não aproveita a busca em voo"
    Se uma chave observada já está buscando quando você invalida, essa busca pode ter
    saído **antes** da escrita que motivou a invalidação. Por isso o `QueryClient` aborta
    o `signal` dela e começa outra: a resposta antiga nunca entra no cache como fresca.
    Quem estava esperando a busca abortada (um `fetchQuery`, o próprio `useQuery`) recebe
    o resultado da nova, e não um `AbortError` — mesmo que a nova termine antes. Chave sem
    `useQuery` ativo só é marcada como velha; a busca em voo dela segue normalmente.

!!! warning "`clear()` e `removeQueries()` não buscam de novo"
    Uma tela montada que lia a chave volta para `pending` e fica assim até remontar, mudar
    de chave ou alguém chamar `invalidateQueries`/`refetch`. É de propósito: buscar
    sozinho logo após o logout dispararia requisições sem token (e um laço
    401 → `onUnauthorized` → logout → `clear()`) ou traria de volta os dados do usuário
    anterior.

### Rebuscar ao voltar para o app ou reconectar

Duas opções rebuscam sozinhas as queries **ativas** (com um `useQuery` montado e
`enabled`) cujo dado está velho:

- `refetchOnAppFocus`: quando o app volta para o primeiro plano (o `AppState` vira
  `active`).
- `refetchOnReconnect`: quando o aparelho recupera a rede. Usa o `expo-network`, uma peer
  opcional carregada só quando alguma query pede a opção:

```bash
npx expo install expo-network
```

Ligue no client inteiro ou só numa query:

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

| Valor (`RefetchTrigger`) | O que faz |
| --- | --- |
| `true` | Rebusca a query ativa quando o dado está velho (`staleTime` passou ou foi invalidado). |
| `'always'` | Rebusca a query ativa mesmo com o dado fresco. |
| `false` (padrão) | Não rebusca. |

- A opção da query vence a do client. `refetchOnWindowFocus`, o nome do web, vale como
  sinônimo de `refetchOnAppFocus` (código copiado do web funciona igual).
- Voltar para o app **sem rede** não rebusca nada; a reconexão cuida disso quando
  `refetchOnReconnect` está ligado.
- Uma busca já em voo é aproveitada, não recomeçada.
- Quem liga os eventos é o provider: `QueryProvider` e `QueryClientProvider` chamam
  `client.mount()` ao montar e `client.unmount()` ao desmontar. Um `QueryClient` usado
  fora deles só escuta depois de você chamar `mount()`.

As fontes dos eventos são o `focusManager` e o `onlineManager`, com os nomes do TanStack
Query. Troque a fonte com `setEventListener(setup)` ou informe o estado à mão — útil em
teste ou com uma sonda de rede própria:

```tsx
import { focusManager, onlineManager } from 'tempest-react-native-sdk/query';

onlineManager.setEventListener((setOnline) => {
  const timer = setInterval(() => {
    fetch('https://api.exemplo.com/health', { method: 'HEAD' }).then(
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

| Membro | `focusManager` | `onlineManager` |
| --- | --- | --- |
| Ler | `isFocused()` | `isOnline()` |
| Informar | `setFocused(boolean)` | `setOnline(boolean)` |
| Trocar a fonte | `setEventListener(setup)` | `setEventListener(setup)` |
| Ouvir | `subscribe(listener)` | `subscribe(listener)` |
| Fonte padrão | `AppState` | `expo-network` (no web, eventos `online`/`offline`) |

`setup` (`ManagerEventSetup`) recebe o setter e devolve a função de limpeza. A fonte só é
ligada enquanto alguém escuta.

!!! info "Diferença do web"
    No TanStack Query `refetchOnReconnect` vem ligado. Aqui os dois vêm **desligados**: o
    da rede depende de uma peer que o app pode não ter. Sem o `expo-network`, ligar
    `refetchOnReconnect` só avisa uma vez em desenvolvimento e não rebusca nada.

## Presets de tempo

| Constante | Chaves | Uso |
| --- | --- | --- |
| `STALE_TIME` | `SHORT` (30 s), `DEFAULT` (5 min), `LONG` (30 min), `INFINITE` | Quanto tempo o dado conta como fresco. |
| `CACHE_TIME` | `SHORT` (5 min), `DEFAULT` (30 min), `LONG` (1 h) | `gcTime`: quanto tempo um dado sem leitor fica no cache. |
| `REFETCH_TIME` | `REALTIME` (5 s), `FAST` (30 s), `DEFAULT` (1 min), `SLOW` (5 min) | `refetchInterval`. |

## Query keys tipadas: `createQueryKeys`

Uma fábrica de chaves por recurso. Toda chave começa com o escopo, então
`invalidateQueries({ queryKey: keys.all })` acerta tudo do recurso de uma vez:

```tsx
import { createQueryKeys } from 'tempest-react-native-sdk/query';

export const productKeys = createQueryKeys('products', {
  list: (filters: { q?: string }) => ['list', filters],
  detail: (id: number) => ['detail', id],
  featured: ['featured'],
});
```

`productKeys.all` é `['products']`, `productKeys.detail(7)` é `['products', 'detail', 7]` e
`productKeys.featured` é `['products', 'featured']`.

!!! note "`hashKey` e `matchesKey`"
    `hashKey(key)` é o hash estável da chave: JSON com as chaves dos objetos ordenadas, então
    `[{ a: 1, b: 2 }]` e `[{ b: 2, a: 1 }]` caem na mesma entrada. `matchesKey(key, prefix,
    exact?)` é o casamento por prefixo que `invalidateQueries`, `cancelQueries` e
    `removeQueries` usam. Os dois estão exportados para quem escreve integração própria.

## `useQuery`

Lê uma chave do cache, busca quando falta ou está velha, e re-renderiza a cada mudança:

```tsx
import { Text } from 'react-native';

import { createApiClient } from 'tempest-react-native-sdk/http';
import { createQueryKeys, REFETCH_TIME, STALE_TIME, useQuery } from 'tempest-react-native-sdk/query';

const api = createApiClient({ baseURL: 'https://api.exemplo.com', prefix: '/api' });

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

  if (product.isPending) return <Text>Carregando...</Text>;
  if (product.isError) return <Text>{product.error?.message}</Text>;
  return <Text>{product.data}</Text>;
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `queryKey` | `QueryKey` | — (obrigatório) | A chave (um array). |
| `queryFn` | `(context) => Promise<TData> \| TData` | — (obrigatório) | Busca o dado. Recebe `{ queryKey, signal }`. |
| `enabled` | `boolean` | `true` | `false` não busca (nem pelo `invalidateQueries`). |
| `select` | `(data) => TSelected` | — | Deriva o que a tela recebe; o cache guarda o dado inteiro. |
| `initialData` | `TData` | — | Escrito no cache se a chave estiver vazia. |
| `placeholderData` | `TData \| (previous) => TData` | — | Mostrado enquanto a chave não tem dado, sem ir para o cache. |
| `refetchInterval` | `number \| false` | — | Rebusca a cada N ms enquanto montado. |
| `staleTime` | `number` | do client | Janela de frescor. |
| `gcTime` | `number` | do client | Tempo no cache sem leitor. |
| `retry` | `RetryValue` | do client | `boolean`, número de repetições ou `(failureCount, error) => boolean`. |
| `retryDelay` | `number \| (attempt) => number` | exponencial, até 30 s | Espera entre tentativas. |
| `refetchOnAppFocus` | `boolean \| 'always'` | do client (`false`) | Rebusca ao voltar para o app. Veja [Rebuscar ao voltar para o app](#rebuscar-ao-voltar-para-o-app-ou-reconectar). |
| `refetchOnReconnect` | `boolean \| 'always'` | do client (`false`) | Rebusca ao recuperar a rede (precisa do `expo-network`). |

O resultado (`UseQueryResult`) traz `data`, `error`, `status` (`'pending' | 'success' |
'error'`), `fetchStatus` (`'idle' | 'fetching'`), `isPending`, `isLoading` (pendente **e**
buscando), `isFetching`, `isSuccess`, `isError`, `isPlaceholderData`, `dataUpdatedAt` e
`refetch()`.

!!! tip "Repasse o `signal`"
    O `signal` do `queryFn` aborta quando a busca é cancelada (`cancelQueries`,
    `removeQueries`, `clear`) ou substituída por um `invalidateQueries`. Passado ao
    `api.get`, ele também cancela a requisição HTTP.

!!! note "`keepPreviousData`"
    `placeholderData: keepPreviousData` mantém o dado da chave anterior na tela enquanto a
    nova carrega — o padrão de paginação. O `usePaginatedQuery` já faz isso.

### `shouldRetryQuery`

O `retry` padrão das queries: `shouldRetryQuery(failureCount, error)` repete **uma vez**,
e só erro que pode dar certo na segunda: um que não tem formato de `ApiError` (falha de
transporte) ou um `ApiError` com status de `isRetriableStatus` (`0`, `408`, `425`, `429`,
`5xx`). Um 403 ou um 404 falham de primeira. Para voltar ao comportamento antigo de repetir
qualquer erro, passe `defaultOptions={{ queries: { retry: 1 } }}`.

## `useMutation`

Para escrever. O ciclo é `onMutate` → `mutationFn` → `onSuccess` ou `onError` →
`onSettled`, o mesmo do TanStack Query. O valor que `onMutate` devolve chega como `context`
nos outros callbacks — o lugar de guardar o estado para desfazer uma atualização otimista:

```tsx
import { Button } from 'react-native';

import { createApiClient } from 'tempest-react-native-sdk/http';
import { createQueryKeys, useMutation, useQueryClient } from 'tempest-react-native-sdk/query';

const api = createApiClient({ baseURL: 'https://api.exemplo.com', prefix: '/api' });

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
      title={rename.isPending ? 'Salvando...' : 'Renomear'}
      onPress={() => rename.mutate('Novo nome', { onSuccess: () => console.log('ok') })}
    />
  );
}
```

| Opção | Tipo | Descrição |
| --- | --- | --- |
| `mutationFn` | `(variables) => Promise<TData> \| TData` | A escrita. Obrigatório. |
| `onMutate` | `(variables) => TContext` | Roda antes; o retorno vira `context`. |
| `onSuccess` | `(data, variables, context) => unknown` | Depois do sucesso (aguardado). |
| `onError` | `(error, variables, context) => unknown` | Depois da falha (aguardado). |
| `onSettled` | `(data, error, variables, context) => unknown` | Sempre, por último. |
| `retry` | `RetryValue` | Padrão: o `defaultOptions.mutations.retry` do client (`0`). |
| `retryDelay` | `number \| (attempt) => number` | Espera entre tentativas. |

O resultado (`UseMutationResult`) tem `mutate(variables, callbacks?)`,
`mutateAsync(variables)`, `reset()`, `data`, `error`, `variables`, `status` (`'idle' |
'pending' | 'success' | 'error'`) e os booleanos `isIdle`, `isPending`, `isSuccess`,
`isError`.

!!! tip "`mutate` ou `mutateAsync`?"
    `mutate` nunca rejeita: o erro vai para os callbacks (os do hook e os por chamada,
    `MutateOptions`). `mutateAsync` devolve a promise e rejeita com o erro — use dentro de
    `try/catch`.

!!! tip "`mutate` e `mutateAsync` são estáveis"
    Os dois mantêm a identidade entre renders e sempre rodam as opções do render mais
    recente (lidas por ref). Pode colocá-los na lista de dependências de um `useEffect`
    ou `useCallback` sem disparar o efeito a cada render.

Quando um callback do hook lança, a regra é: a escrita que já aconteceu não vira falha
de escrita.

| Quem lança | `onError` do hook | `onSettled` do hook | `mutateAsync` | `error` / `status` |
| --- | --- | --- | --- | --- |
| `onSuccess` (depois de `mutationFn` resolver) | **Não** roda | Roda uma vez | Rejeita com o erro do `onSuccess` | Esse erro / `'error'` |
| `onSettled` (depois do sucesso) | **Não** roda | Já rodou (uma vez) | Rejeita com o erro do `onSettled` | Esse erro / `'error'` |
| `onError` (depois de `onMutate`/`mutationFn` falhar) | Já rodou | Roda mesmo assim | Rejeita com o erro do `onError` | Esse erro / `'error'` |

Em todos os casos o `error` da mutation é **o mesmo** erro que rejeita o `mutateAsync`
(o primeiro que um callback lançou; sem callback lançando, o erro da escrita). O
`onError` **por chamada** do `mutate` recebe esse mesmo erro, porque ele só observa a
promise do `mutateAsync`.

### Atualização otimista em listas: `upsertById` e `removeById`

Dois construtores de atualizador para `setQueryData` sobre um array em cache.
`upsertById(idField?)` insere o item ou mescla sobre o que tem o mesmo id;
`removeById(idField?)` tira o que tem o id. `idField` é `'id'` por padrão.

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
import {
  createQueryKeys,
  removeById,
  upsertById,
  useMutation,
  useQueryClient,
} from 'tempest-react-native-sdk/query';

const api = createApiClient({ baseURL: 'https://api.exemplo.com', prefix: '/api' });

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

## Paginação

Os dois formatos de envelope que o `tempest-fastapi-sdk` (e o `fastapi-pagination`) devolvem:

| Tipo | Campos |
| --- | --- |
| `OffsetPage<T>` | `items`, `total`, `page`, `pages`, `size?`, `page_size?` |
| `CursorPage<T>` | `items`, `next_cursor`, `has_more`, `limit` |
| `OffsetParams` | `page?`, `size?`, `page_size?`, `order_by?`, `ascending?` |
| `CursorParams` | `cursor?`, `limit?`, `order_by?`, `ascending?` |

### `usePaginatedQuery`

Paginação por offset, com o dado da página anterior na tela enquanto a próxima carrega.
Trocar a `queryKey` volta para a página 1.

```tsx
import { Button, Text, View } from 'react-native';

import { createApiClient } from 'tempest-react-native-sdk/http';
import { usePaginatedQuery, type OffsetPage } from 'tempest-react-native-sdk/query';

const api = createApiClient({ baseURL: 'https://api.exemplo.com', prefix: '/api' });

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
      <Text>{`Página ${products.pageNumber} de ${products.pageCount} (${products.total})`}</Text>
      <Button title="Anterior" onPress={products.prev} disabled={!products.hasPrev} />
      <Button title="Próxima" onPress={products.next} disabled={!products.hasNext} />
    </View>
  );
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `queryKey` | `QueryKey` | — (obrigatório) | Prefixo; a página e o tamanho são acrescentados. |
| `queryFn` | `(params: OffsetParams, context: PageFetchContext) => Promise<OffsetPage<T>>` | — (obrigatório) | Recebe `page`, o tamanho e, com `orderBy`, `order_by`/`ascending`; o segundo argumento traz o `signal` da query. |
| `initialPage` | `number` | `1` | Página inicial quando não controlado. |
| `page` / `onPageChange` | `number` / `(page) => void` | — | Modo controlado. |
| `pageSize` | `number` | `20` | Tamanho da página. |
| `sizeParam` | `'size' \| 'page_size'` | `'size'` | Nome do parâmetro de tamanho. |
| `orderBy` | `string` | — | Campo de ordenação. |
| `ascending` | `boolean` | `false` | Direção. |

Além disso aceita as opções do `useQuery` (exceto `select` e `placeholderData`). O
resultado tem `page` (o envelope), `items`, `pageNumber`, `pageCount`, `total`, `hasNext`,
`hasPrev`, `isLoading`, `isFetching`, `error`, `setPage`, `next`, `prev` e `refetch`.

### `useCursorQuery`

Lista infinita por cursor: carrega o primeiro lote e `fetchNextPage` acrescenta o próximo
enquanto `has_more` for verdadeiro. Combina com o `onEndReached` da `FlatList`:

```tsx
import { FlatList, Text } from 'react-native';

import { createApiClient } from 'tempest-react-native-sdk/http';
import { useCursorQuery, type CursorPage } from 'tempest-react-native-sdk/query';

const api = createApiClient({ baseURL: 'https://api.exemplo.com', prefix: '/api' });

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

Opções: `queryKey`, `queryFn` (recebe `CursorParams` e `{ signal }`), `limit` (padrão `20`), `orderBy`,
`ascending` (padrão `false`), mais as do `useQuery` exceto `select`, `placeholderData` e
`initialData`. O resultado tem `items` (todos os lotes achatados), `pages`, `hasNextPage`,
`isLoading`, `isFetchingNextPage`, `error`, `fetchNextPage` e `refetch`.

!!! warning "Recarregar volta para o primeiro lote"
    Os lotes vivem no cache sob a chave. `refetch` e `invalidateQueries` buscam só o
    primeiro lote e substituem a lista inteira.

Um `fetchNextPage` que ainda estava em voo quando os lotes em cache foram trocados (um
`refetch`, um `invalidateQueries`, um `setQueryData`) é **descartado**: ele continuaria
uma lista que não existe mais, e acrescentá-lo traria itens duplicados ou buracos. Basta
chamar `fetchNextPage` de novo. Desmontar a tela aborta o lote em voo.

### `PageFetchContext`: o `signal` da paginação

O `queryFn` do `usePaginatedQuery` e do `useCursorQuery` recebe um segundo argumento,
`PageFetchContext` (`{ signal }`). Os parâmetros de página continuam sozinhos no
primeiro, para irem direto em `params`; repasse o `signal` ao `api.get` e a requisição
HTTP é cancelada junto:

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

| De onde vem o `signal` | Aborta quando |
| --- | --- |
| `usePaginatedQuery`, e o primeiro lote do `useCursorQuery` | O `signal` da query: `cancelQueries`, `removeQueries`, `clear` ou um `invalidateQueries` que recomeça a busca. |
| Lotes do `fetchNextPage` | A tela desmonta. |

### Utilitários de envelope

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

`emptyOffsetPage(pageSize?)` é uma página vazia (bom para `initialData`); `isOffsetPage` e
`isCursorPage` são type guards para um corpo desconhecido.

## Recapitulando

- O `QueryClient` nativo é do SDK, sem `@tanstack/react-query`; os nomes e o contrato das
  opções desta página são os mesmos do web.
- `QueryProvider` (já dentro do `AppProviders`) aplica os padrões: 5 min de `staleTime`,
  30 min de `gcTime`, uma repetição só para erro recuperável, nenhuma em mutation.
- `createQueryKeys` organiza as chaves; `useQuery` lê, `useMutation` escreve,
  `invalidateQueries`/`setQueryData` atualizam.
- `invalidateQueries` aborta e recomeça a busca em voo de uma chave observada; quem
  esperava por ela recebe o resultado novo.
- `mutate`/`mutateAsync` são estáveis; um erro no `onSuccess`/`onSettled` não chama o
  `onError` e vira o `error` que rejeita o `mutateAsync`.
- `usePaginatedQuery` para páginas numeradas, `useCursorQuery` para lista infinita; os dois
  passam `{ signal }` (`PageFetchContext`) como segundo argumento do `queryFn`.
- `clear()` no logout; nada rebusca sozinho depois dele.
- `refetchOnAppFocus` e `refetchOnReconnect` (desligados por padrão) rebuscam as queries
  ativas e velhas ao voltar para o app e ao recuperar a rede; `focusManager` e
  `onlineManager` são as fontes desses eventos.

Próximo: o CRUD pronto sobre esse cache, no [Data Provider](data-provider.md).
