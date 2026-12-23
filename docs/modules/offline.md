# Offline e sincronização

O subpath `tempest-react-native-sdk/offline` resolve dois problemas de app que vive no
celular: **saber se há conexão** e **não perder o que o usuário fez sem ela**. 📶

- `createOfflineSync` monta um motor *offline-first*: uma fila durável de mutações
  (*outbox*) entregue em ordem, seguida de um *pull* paginado das mudanças do servidor.
- `useOfflineSync` e `useSyncStatus` ligam esse motor à interface.
- `lastWriteWins` e `higherVersionWins` resolvem conflito no `applyRemote`.
- `watchNetwork`, `isNetworkStateOnline` e `useOnline` dizem se vale a pena tentar o
  servidor.
- `OfflineIndicator` é a barra pronta de "você está offline".
- `StorageFullError` e `isQuotaExceededError` tratam disco cheio.

```tsx
import { createOfflineSync, useOfflineSync } from 'tempest-react-native-sdk/offline';
```

## Instale a peer

```bash
npx expo install expo-network
```

A conectividade vem do `expo-network` (Android, iOS e web). A fila é gravada pelo
`StorageAdapter` padrão do SDK, o AsyncStorage (`@react-native-async-storage/async-storage`),
que já é peer obrigatória do pacote.

!!! info "O `expo-network` é opcional"
    O `/offline` não importa o `expo-network` no topo do módulo: ele é carregado na primeira
    leitura da rede (`watchNetwork`, `useOnline`, o `isOnline` padrão do motor). Sem ele, o
    aparelho conta como sempre online, nada dispara ao voltar a rede, e o build de
    desenvolvimento avisa uma vez. Para dispensar a peer, passe `isOnline` ao
    `createOfflineSync` e `flushOnOnline: false` ao `useOfflineSync`.

!!! note "Expo Go ou development build"
    O `expo-network` é um módulo do Expo SDK e não pede config plugin. Se o Expo Go da sua
    versão não o trouxer, gere um *development build*
    (`npx expo run:android|ios` ou `npx eas-cli@latest build --profile development`).

## O motor: `createOfflineSync`

Crie **um motor por coleção**, fora de componente (num módulo), e reaproveite-o no app
inteiro. Ele recebe como entregar cada mutação e, opcionalmente, como puxar as mudanças do
servidor:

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
    console.log('aplicar localmente', item.id);
  },
  coalesce: true,
});
```

O que acontece em cada `flush`:

1. Se o aparelho está offline, a rodada é **pulada** (`skipped: true`, fase `"offline"`).
2. A fila é entregue em ordem FIFO. Se `deliver` lança, a entrada fica na fila com
   `attempts` e `lastError` atualizados, e **as entradas seguintes do mesmo registro**
   esperam (`deferred`). Outros registros seguem normalmente.
3. Com a fila entregue, `pullPage` é chamado página a página a partir da *watermark*
   (o último `serverTime`), e cada item passa por `applyRemote`.
4. No fim, a nova `serverTime` vira a watermark.

!!! tip "Use o `entry.id` como chave de idempotência"
    Uma entrega pode chegar ao servidor e a resposta se perder no caminho. Nesse caso a
    entrada continua na fila e será enviada de novo. Mandar `entry.id` num header
    `Idempotency-Key` deixa o backend descartar a repetição.

### Opções (`OfflineSyncConfig`)

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `databaseName` | `string` | — | Namespace da fila no storage. Obrigatório. |
| `tableName` | `string` | `"outbox"` | Nome da fila dentro do namespace. A chave fica `"<databaseName>:<tableName>"`. |
| `deliver` | `(entry) => Promise<void>` | — | Envia uma entrada. Lance erro para mantê-la na fila. Obrigatório. |
| `pullPage` | `(since, cursor) => Promise<PullPage>` | — | Busca uma página de mudanças do servidor. Omita para sync só de envio. |
| `applyRemote` | `(item) => Promise<void>` | — | Aplica um item puxado no armazenamento local. |
| `watermark` | `WatermarkStore \| { storageKey }` | `{ storageKey: "<databaseName>:watermark" }` | Onde guardar a watermark. |
| `storage` | `StorageAdapter` | `createExpoStorage()` | Onde a fila e a watermark moram. Adição do native. |
| `isOnline` | `() => boolean` | último estado do `expo-network` | Checagem antes de cada rodada. |
| `coalesce` | `boolean \| (folded, next) => TPayload` | — | Junta `update`s seguidos do mesmo registro numa entrega só. |
| `onEntryDelivered` | `(entry) => void \| Promise<void>` | — | Chamado após cada entrega bem-sucedida. |
| `onEntryFailed` | `(entry, error) => void \| Promise<void>` | — | Chamado após cada falha. |
| `idPrefix` | `string` | `""` | Prefixo dos ids gerados para as entradas. |
| `version` | `number` | — | Aceito por paridade com o web; sem efeito. |

### `coalesce`: menos requisições

Com `coalesce: true`, uma sequência de `update`s do mesmo registro (depois do `create`, se
houver) vira uma entrega só, com o `payload` do último. Passe uma função
`(folded, next) => merged` para mesclar campos em vez de substituir. Um `delete` nunca é
mesclado. O total aparece em `summary.coalesced`.

### O motor (`OfflineSync`)

| Método | Descrição |
| --- | --- |
| `enqueue(op, recordId, payload?)` | Grava uma mutação na fila e devolve o id. Rejeita com `StorageFullError` com disco cheio. |
| `flush(trigger?)` | Entrega a fila e puxa. Chamadas concorrentes recebem a mesma promessa. Devolve um `SyncRunSummary`. |
| `pendingCount()` / `listPending()` | Quantas entradas e quais estão na fila. |
| `clearOutbox()` | Esvazia a fila (logout). Interrompe uma rodada em andamento. |
| `resetWatermark()` | Esquece a watermark (troca de conta). Interrompe uma rodada em andamento. |
| `getState()` / `subscribe(listener)` | Snapshot imutável do estado e assinatura de mudanças. |
| `dispose()` | Para de ouvir a rede e solta os assinantes. |

`SyncRunSummary` traz `trigger`, `succeeded`, `failed`, `deferred`, `durationMs`,
`skipped`, `lastError` e, quando for o caso, `interrupted` e `coalesced`.

!!! info "Diferença do web"
    No `tempest-react-sdk` a fila vive no IndexedDB. Aqui ela é um JSON num
    `StorageAdapter` (AsyncStorage por padrão), a conectividade vem do `expo-network` e
    `pullPage` é opcional. Dono por usuário (`getPrincipal`, `foreignEntries`), trava
    entre abas e anexos **não existem** no native: um processo do app é dono da fila. Por
    isso `held`, `uploadedBytes`, `totalBytes` e `pendingBytes` do estado são sempre `0`.

!!! warning "Sem AsyncStorage, a fila é só memória"
    Se o módulo nativo do AsyncStorage não estiver disponível (build antigo, runtime sem
    ele), `createExpoStorage()` cai para storage em memória com um `console.warn`, e a fila
    some quando o app fecha. Nesse caso `state.persisted` é `false`: mostre um aviso na tela
    quando ele for `false` em vez de caçar o `console.warn`.

!!! warning "Storage que falha ao ler"
    Se o storage falhar ao ler a fila, ela **não** é apagada: o estado vai para
    `phase: "error"` com `lastError`, `enqueue`/`pendingCount`/`listPending` rejeitam e o
    próximo uso tenta ler de novo. Só uma fila que não é JSON válido é descartada.

### `state.persisted` e `StorageAdapter.persistent`

`state.persisted` diz se a fila sobrevive a um restart do app. Ele vem da flag opcional
`persistent` do `StorageAdapter` que você passou em `storage`:

| Adapter | `persistent` | `state.persisted` |
| --- | --- | --- |
| `createExpoStorage()` com AsyncStorage | `true` | `true` |
| `createExpoStorage()` sem o módulo nativo (fallback em memória) | `false` | `false` |
| `createMemoryStorage()` | `false` | `false` |
| Adapter próprio sem a flag | omitida | `true` (omitida = persistente) |

Num adapter próprio que guarda só em memória, declare `persistent: false` para o estado não
mentir.

## Na tela: `useOfflineSync`

O hook assina o motor e pode disparar `flush` sozinho: na montagem, quando a conexão volta
e num intervalo.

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
        title: 'Comprar pão',
        done: false,
        updatedAt: new Date().toISOString(),
      });
      void sync.flush('after-mutation');
    } catch (error) {
      if (error instanceof StorageFullError) {
        Alert.alert('Armazenamento cheio', 'Sincronize antes de continuar.');
        return;
      }
      throw error;
    }
  }

  return (
    <View>
      <ThemedText>
        {sync.syncing ? 'Sincronizando…' : `${sync.pending} alteração(ões) na fila`}
      </ThemedText>
      {sync.lastError ? <ThemedText>Erro: {sync.lastError}</ThemedText> : null}
      <Button label="Nova tarefa" onPress={() => void addTodo()} />
      <Button label="Sincronizar agora" variant="secondary" onPress={() => void sync.flush()} />
    </View>
  );
}
```

A mensagem de `StorageFullError` é em PT-BR ("O armazenamento do dispositivo está
cheio."). Ele tem `code: 'storageFull'`, e a frase em pt-BR e inglês está na chave
`tempest.storageFull.message` do catálogo: `t('tempest.storageFull.message')` mostra no
idioma do app.

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `flushOnMount` | `boolean` | `false` | `flush("boot")` ao montar. |
| `flushOnOnline` | `boolean` | `true` | `flush("online-event")` quando a conexão volta (via `expo-network`). |
| `intervalMs` | `number` | `0` | `flush("interval")` periódico. `0` desliga. |

O retorno é o `SyncState` (`phase`, `pending`, `lastSummary`, `lastError`,
`lastSyncedAt`, `persisted`...) mais `syncing`, `enqueue` e `flush`.

!!! tip "Monte o hook uma vez"
    Cada `useOfflineSync` com `flushOnOnline` abre o próprio ouvinte de rede. Use-o na tela
    (ou layout) que dirige a sincronização e, nos outros lugares, só `useSyncStatus`.

## Indicador: `useSyncStatus`

Para um selo ou ícone basta a versão só-leitura, que reduz o estado a um tom, nesta
prioridade: `syncing` → `offline` → `error` → `pending` → `idle`.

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
    status.tone === 'pending' ? `${status.pending} pendente(s)` : status.tone;
  return <Badge label={label} variant={TONE[status.tone]} />;
}
```

`SyncStatus` tem `tone`, `pending`, `held`, `syncing`, `offline` e `lastError`.

## Conflitos: `lastWriteWins` e `higherVersionWins`

As duas funções recebem o registro local (ou `undefined` se ele é novo), o remoto e uma
função que lê o campo de comparação, e devolvem o vencedor. **Empate fica com o remoto**:
o servidor é a autoridade.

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

`lastWriteWins` aceita timestamp em epoch ms, string ISO ou `Date` (uma string inválida
vale `0`). Quando o backend tem um contador de versão, prefira `higherVersionWins`, que não
depende de relógio:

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

!!! warning "Relógio do celular"
    `lastWriteWins` compara relógios. O relógio do aparelho pode estar errado; se o
    `updatedAt` local é gerado no celular, um aparelho adiantado "vence" sempre. Gere o
    timestamp no servidor ou use versão.

## Logout e troca de conta

```tsx
import { todoSync } from '../sync/todos';

export async function logout(): Promise<void> {
  await todoSync.clearOutbox();
  todoSync.resetWatermark();
}
```

`clearOutbox` entra na mesma fila de escrita dos `save`s, então um `save` antigo em voo não
ressuscita a fila depois do logout.

## Testes: storage em memória

Passe `storage` e `isOnline` para isolar o motor em teste (com `createMemoryStorage()`,
`state.persisted` é `false`):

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

## Disco cheio: `StorageFullError` e `isQuotaExceededError`

`enqueue` rejeita com `StorageFullError` quando o aparelho recusa a gravação por falta de
espaço (o erro original fica em `cause`). Use `instanceof`, como no exemplo do
`useOfflineSync`.

`isQuotaExceededError(error)` serve para as suas próprias gravações: reconhece os nomes do
browser (`QuotaExceededError`) e as mensagens nativas (`SQLITE_FULL`, "disk is full", "No
space left on device"), também dentro de `cause`, `inner` ou `failures`.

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

## Conectividade

### `watchNetwork` e `isNetworkStateOnline`

`watchNetwork(onOnline?)` acompanha a rede com o `expo-network` e chama `onOnline` a cada
transição offline → online, o equivalente do evento `online` do browser. Lembre de chamar
`dispose()`.

```tsx
import { useEffect } from 'react';

import { watchNetwork } from 'tempest-react-native-sdk/offline';

export function useReconnectLogger() {
  useEffect(() => {
    const watcher = watchNetwork(() => console.log('Conexão voltou'));
    console.log('online agora?', watcher.isOnline());
    return () => watcher.dispose();
  }, []);
}
```

`isOnline()` começa `true` até a primeira leitura chegar. `isNetworkStateOnline(state)`
aplica a mesma regra a um `NetworkState` do `expo-network`: conectado e sem
`isInternetReachable === false` (`undefined` significa "ainda não verificado" e conta
como online).

### `useOnline`

Hook que re-renderiza quando a conectividade muda. Com `pingUrl`, também faz um `HEAD`
periódico e só devolve `true` se o servidor respondeu: útil em Wi-Fi com portal cativo.

```tsx
import { useOnline } from 'tempest-react-native-sdk/offline';
import { Button } from 'tempest-react-native-sdk/ui';

export function SendButton({ onSend }: { onSend: () => void }) {
  const online = useOnline({ pingUrl: 'https://api.example.com/health', intervalMs: 15_000 });
  return <Button label={online ? 'Enviar' : 'Sem conexão'} disabled={!online} onPress={onSend} />;
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `pingUrl` | `string` | — | URL sondada com `HEAD`. Sem ela, só o estado do `expo-network`. |
| `intervalMs` | `number` | `30000` | Intervalo entre sondagens. |
| `timeoutMs` | `number` | `5000` | Aborta a sondagem e considera offline. |

A sondagem também roda a cada mudança de rede e sempre que o app volta para o primeiro
plano (o equivalente nativo do `visibilitychange`).

!!! info "Diferença do web"
    No web o `useOnline` lê `navigator.onLine`. Aqui ele lê o `expo-network`; no Android o
    sistema valida a internet (`isInternetReachable`), no iOS esse campo nem sempre vem.

## `OfflineIndicator`

Barra pronta que aparece enquanto o aparelho está offline e pisca uma confirmação quando a
conexão volta. Ela é `position: absolute` no pai, então monte-a **na raiz** da tela ou do
layout:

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

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `position` | `'top' \| 'bottom'` | `'bottom'` | Onde fixar a barra (respeita a safe area). |
| `offlineLabel` | `ReactNode` | `tempest.offline.offline` ("Você está offline. As alterações serão sincronizadas ao reconectar.") | Mensagem offline. |
| `onlineLabel` | `ReactNode` | `tempest.offline.online` ("Conexão restabelecida.") | Mensagem ao reconectar. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma dos rótulos embutidos. |
| `onlineFlashMs` | `number` | `3000` | Duração do aviso de reconexão. `0` desliga. |
| `children` | `ReactNode` | — | Substitui o corpo inteiro (ícone e texto). |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da barra. |

Aceita também as demais `ViewProps` (`testID`, por exemplo).

!!! note "Acessibilidade"
    O componente mantém uma região `role="status"` com `aria-live="polite"` mesmo online,
    para o leitor de tela anunciar a mudança. No iOS ele também chama
    `AccessibilityInfo.announceForAccessibility`.

!!! info "Diferença do web"
    `locale` é adição nativa. Os textos padrão saem do catálogo do `I18nProvider`
    (`tempest.offline.*`); `offlineLabel` e `onlineLabel` vencem. Veja
    [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma).

## Recapitulando

- Um `createOfflineSync` por coleção, criado fora de componente; `deliver` lança para
  manter a entrada na fila.
- `useOfflineSync` dirige a sincronização; `useSyncStatus` só exibe.
- `state.persisted` vem de `StorageAdapter.persistent`: `false` quando a fila vive só em
  memória (`createMemoryStorage()` ou o fallback do `createExpoStorage()`).
- Conflito: `higherVersionWins` quando há versão, `lastWriteWins` com timestamp do servidor.
- `StorageFullError` em `enqueue`; `isQuotaExceededError` para as suas gravações.
- `useOnline` / `watchNetwork` para conectividade e `OfflineIndicator` na raiz da tela.
- Preferências e storage do SDK: veja o tutorial [Preferências e storage](../tutorial/preferences.md).
