# Dados com /http e /query

As tarefas vivem só na memória da tela. Nesta página elas passam a vir de uma **API**: você
cria um cliente HTTP com `tempest-react-native-sdk/http` e guarda as respostas em cache com
`tempest-react-native-sdk/query`. 🌐

Os dois têm a mesma API do `tempest-react-sdk` web, então o código de dados pode ser
praticamente o mesmo nas duas plataformas.

## Instale a peer do `/http`

```bash
npx expo install expo-crypto
```

O `/query` não pede nada: o query client é do próprio SDK, sem dependência externa.

## A camada de dados

Vamos usar o [JSONPlaceholder](https://jsonplaceholder.typicode.com), uma API pública de
testes. Crie `src/api/todos.ts`:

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

Por partes:

`createApiClient({ baseURL })`
:   Cria o cliente. Os métodos são `get`, `post`, `put`, `patch`, `delete` e `upload`, todos
    tipados com genérico (`api.get<Todo[]>(...)`). O corpo vai em `{ body }` e é
    serializado como JSON; `params` vira a query string. Falhas viram um
    `TempestApiError` com `status`, `detail` e, em erros de validação, `fields`.

`createQueryKeys('todos', { list: ['list'] })`
:   Uma fábrica de chaves de cache. `todoKeys.list` é `['todos', 'list']` e
    `todoKeys.all` é `['todos']`, o prefixo de tudo do recurso.

`useQuery({ queryKey, queryFn })`
:   Busca, guarda em cache e devolve `data`, `isPending`, `isError`, `error`, `refetch`...
    O `queryFn` recebe um `signal`: repassado ao cliente, ele cancela a requisição quando
    ela não é mais necessária.

`useMutation({ mutationFn, onSuccess })`
:   Para escrever. `mutate(variáveis)` dispara; `isPending` diz se está em andamento.

`queryClient.setQueryData(chave, atualizador)`
:   Atualiza o cache na hora, sem esperar outra busca.

!!! note "Por que `setQueryData` e um id local?"
    O JSONPlaceholder finge que salva: responde `201` sempre com o mesmo `id` e não guarda
    nada. Por isso o exemplo insere a tarefa no cache com um id local. Com uma API de
    verdade, o normal é invalidar e buscar de novo:
    `queryClient.invalidateQueries({ queryKey: todoKeys.all })`.

!!! tip "Não precisa montar provider"
    O `AppProviders` já montou o `QueryProvider` lá na [primeira página](index.md). Os
    hooks de query funcionam em qualquer tela.

## A tela consumindo a API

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
          toast.success('Tarefa criada!');
        },
        onError: (error) => {
          toast.error(describeApiError(error, 'Não foi possível criar a tarefa.'));
        },
      }
    );
  }

  return (
    <ScreenLayout edges={['top', 'left', 'right']}>
      <ThemedText type="title">Minhas tarefas</ThemedText>

      <Card variant="outlined">
        <View style={styles.form}>
          <Input
            label="Nova tarefa"
            placeholder="Comprar pão"
            value={title}
            onChangeText={setTitle}
            onSubmitEditing={addTask}
            returnKeyType="done"
          />
          <Button
            label={createTodo.isPending ? 'Salvando...' : 'Adicionar'}
            onPress={addTask}
            disabled={!title.trim() || createTodo.isPending}
          />
        </View>
      </Card>

      {todos.isPending ? (
        <Spinner size="lg" caption="Carregando tarefas" />
      ) : todos.isError ? (
        <ErrorState
          description={describeApiError(todos.error, 'Não foi possível carregar as tarefas.')}
          onRetry={() => void todos.refetch()}
        />
      ) : (
        <ListSection title={`${todos.data?.length ?? 0} tarefa(s)`}>
          {(todos.data ?? []).map((todo) => (
            <ListTile
              key={todo.id}
              title={todo.title}
              rightSlot={
                <Badge
                  label={todo.completed ? 'Feita' : 'Pendente'}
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

O que mudou:

- A lista vem de `useTodos()`. Os três estados ficam explícitos: carregando (`Spinner`),
  erro (`ErrorState`, com botão de tentar de novo) e sucesso (a lista).
- `createTodo.mutate(variáveis, { onSuccess, onError })` aceita callbacks por chamada:
  ótimo para limpar o campo e mostrar o toast certo.
- `describeApiError(erro, fallback)` transforma qualquer erro numa mensagem legível
  (inclusive "sem conexão"), e devolve `''` para requisições canceladas.

??? info "Mais do `/http`"
    O cliente também cuida de token (`getToken`), refresh com uma única tentativa repetida
    no `401` (`refresh`), retry com backoff (`retry`), timeout, `X-Request-ID` e uploads com
    progresso (`uploadWithProgress`) ou retomáveis (`createResumableUpload`). Veja a
    [Referência](../reference/subpaths.md#tempest-react-native-sdkhttp).

??? info "Mais do `/query`"
    Paginação com `usePaginatedQuery` e `useCursorQuery`, atualizações otimistas com
    `upsertById`/`removeById`, e `createQueryClient` para configurar padrões. Veja a
    [Referência](../reference/subpaths.md#tempest-react-native-sdkquery).

!!! check "Funcionou?"
    A lista mostra as dez primeiras tarefas da API. Adicione uma: ela aparece no topo e um
    toast confirma. Desligue a internet e reabra o app para ver o `ErrorState`.

## Listas expansíveis e formatadores

No mobile, `DataList` substitui tabelas com colunas. Use `renderExpanded` para exibir um
painel de detalhe abaixo de cada item (não controlado por padrão; passe `expandedKeys` +
`onExpandedChange` juntos para controlar) e `formatCell` para formatar valores numéricos:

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
  renderItem={(o) => `${o.name} · ${String(formatCell(o.latencyMs, 'duration-ms', 'pt-BR'))}`}
  renderExpanded={(o) => (
    <ThemedText type="small">
      {`${formatDurationMs(o.latencyMs, { locale: 'pt-BR', maxUnit: 'min' })} · ${formatPercent(o.ratio, { locale: 'pt-BR' })}`}
    </ThemedText>
  )}
/>
```

!!! tip "`formatDurationMs` e `formatPercent` com locale"
    `formatDurationMs(4321, { locale: 'pt-BR' })` retorna `"4,32 s"`; com
    `maxUnit: 'min'`, `180000` vira `"3 min"`. Sem opções, mantém exatamente a saída
    antiga. `formatPercent(value, { locale })` usa `"pt-BR"` como padrão.

## Recap

- `createApiClient({ baseURL })` cria um cliente tipado; corpo em `{ body }`.
- `createQueryKeys` organiza as chaves; `useQuery` busca e guarda em cache.
- `useMutation` escreve; `setQueryData` ou `invalidateQueries` atualizam o cache.
- `describeApiError` dá a mensagem certa para o usuário.

O campo de nova tarefa não valida nada. Na próxima página ele vira um formulário de
verdade: [Formulários](forms.md). 📝
