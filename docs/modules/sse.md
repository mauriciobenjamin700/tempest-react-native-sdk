# Server-Sent Events (`/sse`)

Server-Sent Events é o canal mais simples para o servidor **empurrar** eventos para o
app: uma única resposta HTTP que nunca termina, com um evento por bloco de texto.
Serve para notificação, progresso de job, status de pedido, contador ao vivo... tudo
que só vai do servidor para o cliente. Se o app também precisa **enviar** mensagens
pelo mesmo canal, use [WebSocket](websocket.md).

```tsx
import { createEventStream, createTicketEventStream } from 'tempest-react-native-sdk/sse';
import { useEventStream, useTicketEventStream } from 'tempest-react-native-sdk/hooks';
```

O subpath `/sse` traz as funções imperativas; os hooks React (`useEventStream` e
`useTicketEventStream`) moram em `/hooks`, como no SDK web.

## Instalação

A única peer é o próprio `expo`, que todo app Expo já tem: o stream é lido com o
`fetch` de `expo/fetch`.

```bash
npx expo install expo
```

Funciona no **Expo Go**, sem development build.

!!! info "Diferença do web"
    React Native não tem `EventSource`. O SDK lê o stream de um `fetch` com corpo em
    streaming (`expo/fetch`, que expõe `response.body` como `ReadableStream` no
    Android, no iOS e na web) e o interpreta com as regras de `text/event-stream`. O
    comportamento é o mesmo do `EventSource`: envia `Accept: text/event-stream`, manda
    `Last-Event-ID` ao reconectar e trata o fim do corpo como queda. Por isso também
    dá para mandar **headers** (`Authorization`), coisa que o `EventSource` do
    navegador não deixa.

## Quando usar

- Notificações em tempo real enquanto a tela está aberta.
- Progresso de um processamento no backend (upload, relatório, importação).
- Qualquer fluxo servidor → app em que o app não precisa responder pelo mesmo canal.

!!! warning "Só com o app em primeiro plano"
    Quando o sistema suspende o app em segundo plano, a conexão cai. O stream
    reconecta sozinho quando o app volta, mas não entrega nada enquanto está
    suspenso. Para avisar o usuário com o app fechado, use [push](push.md).

## API imperativa: `createEventStream`

Abre o stream na hora e devolve um controlador. Use fora do React (num store, num
serviço) ou dentro de um `useEffect`:

```tsx
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { createEventStream, type EventStreamStatus } from 'tempest-react-native-sdk/sse';

interface Notification {
  id: string;
  message: string;
}

const API_URL = 'https://api.example.com';

export function NotificationsBadge({ token }: { token: string }) {
  const [count, setCount] = useState(0);
  const [status, setStatus] = useState<EventStreamStatus>('idle');

  useEffect(() => {
    const stream = createEventStream<Notification>(`${API_URL}/notifications/stream`, {
      headers: { Authorization: `Bearer ${token}` },
      namedEvents: ['notification'],
      onStatusChange: setStatus,
      onMessage: () => setCount((current) => current + 1),
      onError: (error) => console.warn('SSE caiu', error.status ?? error.message),
    });
    return () => stream.close();
  }, [token]);

  return <Text>{status === 'open' ? `${count} novas` : 'Conectando…'}</Text>;
}
```

O primeiro argumento é a URL completa, **ou uma função** que devolve a URL (síncrona ou
`Promise`). A função é chamada de novo antes de cada conexão, o que serve para
credenciais de vida curta.

O controlador (`EventStreamController`) tem:

| Membro | Tipo | Descrição |
| --- | --- | --- |
| `close()` | `() => void` | Fecha o stream e para de reconectar. |
| `reconnect()` | `() => void` | Reconecta na hora e zera o contador de tentativas. |
| `status` | `EventStreamStatus` | Status atual (somente leitura). |

### Opções

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `headers` | `Record<string, string>` | — | Headers extras da requisição. Exclusivo do native. |
| `withCredentials` | `boolean` | `false` | Envia cookies (`credentials: "include"`). |
| `namedEvents` | `readonly string[]` | `[]` | Eventos nomeados entregues além de `message`. |
| `heartbeatEvents` | `readonly string[]` | `["ping"]` | Eventos tratados como heartbeat: não chamam `onMessage`. |
| `maxRetries` | `number` | `10` | Máximo de reconexões. `0` desliga a reconexão. |
| `initialBackoff` | `number` | `1000` | Primeira espera (ms); dobra a cada tentativa. |
| `maxBackoff` | `number` | `30000` | Teto da espera (ms). |
| `parser` | `(raw: string) => T` | JSON com fallback para texto | Decodifica o `data:`. |
| `onParseError` | `(error, raw) => void` | — | Frame não era JSON e não há `parser`: o frame é descartado. |
| `schema` | `SchemaLike<T>` | — | Schema (Standard Schema ou `.safeParse`, ex.: zod) que todo frame precisa satisfazer. |
| `onValidationError` | `(issues, raw) => void` | — | O `schema` recusou o frame, que foi descartado. |
| `onUrlError` | `(error) => void` | — | A função de URL lançou ou rejeitou; nenhuma conexão foi tentada. |
| `shouldRetryUrl` | `(error) => boolean` | sempre `true` | Se vale tentar de novo depois de uma falha da função de URL. |
| `sessionKey` | `() => SessionKey` | — | Lê a sessão atual. Frame que chega depois de a sessão mudar é descartado e o stream reconecta. |
| `onOpen` | `() => void` | — | Resposta 2xx recebida. |
| `onMessage` | `(message: EventStreamMessage<T>) => void` | — | Um frame foi entregue. |
| `onError` | `(error: EventStreamError) => void` | — | A conexão falhou ou terminou; reconecta se ainda houver tentativas. |
| `onStatusChange` | `(status) => void` | — | O status mudou. |

Cada mensagem (`EventStreamMessage<T>`) traz `event` (nome do evento, `"message"` por
padrão), `data` (o payload decodificado), `id` (o `id:` do servidor, quando houver) e
`raw` (`{ type, data, lastEventId }`, o texto original).

### Reconexão e heartbeat

- Toda falha (rede, status não-2xx, servidor fechando o corpo) chama `onError`, muda
  o status para `"closed"` e agenda uma nova tentativa com backoff exponencial:
  1 s, 2 s, 4 s... até `maxBackoff`.
- Ao abrir com sucesso, o contador volta a zero.
- Gastou as `maxRetries`: o status vai para `"error"` e o stream para. Chame
  `reconnect()` para recomeçar.
- Eventos listados em `heartbeatEvents` (por padrão `ping`) mantêm a conexão viva sem
  chegar no `onMessage`.

!!! info "`EventStreamError`"
    `onError` recebe um `Error` comum com `status` opcional: presente quando o
    servidor respondeu um status não-2xx (`error.status === 401`), ausente quando a
    requisição falhou ou o corpo terminou (`message === "event_stream_ended"`). Não
    há classe para `instanceof`: leia `error.status`.

## Hook: `useEventStream`

A forma React do `createEventStream`. Abre o stream ao montar, fecha ao desmontar e
expõe o status e a última mensagem como estado:

```tsx
import { Pressable, Text, View } from 'react-native';

import { useEventStream } from 'tempest-react-native-sdk/hooks';

interface OrderUpdate {
  orderId: string;
  status: 'paid' | 'shipped' | 'delivered';
}

const API_URL = 'https://api.example.com';

export function OrderTracker({ userId, token }: { userId: string | null; token: string }) {
  const { status, lastMessage, reconnect } = useEventStream<OrderUpdate>(
    `${API_URL}/orders/stream`,
    {
      enabled: userId !== null,
      sessionKey: userId,
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  return (
    <View>
      <Text>Conexão: {status}</Text>
      {lastMessage ? <Text>Pedido {lastMessage.data.orderId}: {lastMessage.data.status}</Text> : null}
      {status === 'error' ? (
        <Pressable accessibilityRole="button" onPress={reconnect}>
          <Text>Reconectar</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
```

Aceita todas as opções do `createEventStream` (menos `onStatusChange`), mais:

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Com `false`, o stream não abre e o status fica `"idle"`. |
| `sessionKey` | `SessionKey` | — | **Valor** (não função) que identifica a sessão. Ao mudar, o stream fecha, `lastMessage` volta a `null` e o stream reabre. |

Retorna `{ status, lastMessage, reconnect }`; `status` é `'idle' | 'connecting' | 'open' |
'closed' | 'error'`.

!!! tip "O que reabre o stream"
    Uma URL **string** reabre o stream quando muda. Uma URL **função** não (uma arrow
    inline é nova a cada render): a versão mais recente é chamada na próxima conexão.
    `headers` e as demais opções são lidos quando o stream abre; mudar só o token não
    reconecta. Se o token muda, passe-o via URL função ou chame `reconnect()`.

## Autenticação por ticket: `createTicketEventStream` e `useTicketEventStream`

O router SSE do `tempest-fastapi-sdk` autentica o stream com um **ticket**: uma
chamada autenticada normal pede um JWT de vida curta, e só ele vai na URL do stream.

| Rota do backend | O que faz |
| --- | --- |
| `POST <prefix>/ticket` | Autenticada. Responde `{ "ticket": "<jwt>", "expires_in": 60 }`. |
| `GET <prefix>/stream?ticket=<jwt>` | Abre o stream. |

O helper faz as duas chamadas e **pede um ticket novo a cada reconexão** (o ticket só
vale para abrir o stream; reconectar com um vencido daria `401`):

```tsx
import { Text, View } from 'react-native';

import { useTicketEventStream } from 'tempest-react-native-sdk/hooks';
import { createApiClient } from 'tempest-react-native-sdk/http';

let accessToken: string | null = null;

const api = createApiClient({
  baseURL: 'https://api.example.com',
  getToken: () => accessToken,
});

interface Alert {
  id: string;
  message: string;
}

export function LiveAlerts({ userId }: { userId: string | null }) {
  const { status, lastMessage } = useTicketEventStream<Alert>({
    client: api,
    enabled: userId !== null,
    sessionKey: userId,
    onUrlError: (error) => console.warn('ticket recusado', error),
  });

  return (
    <View>
      <Text>Alertas: {status}</Text>
      {lastMessage ? <Text>{lastMessage.data.message}</Text> : null}
    </View>
  );
}
```

Opções extras (além de todas as do stream):

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `client` | `TicketEventStreamClient` | obrigatório | Cliente autenticado: precisa de `post(path)`; `url(path, params)` é opcional. O `createApiClient` de `/http` serve. |
| `baseURL` | `string` | — | Usado para montar a URL do stream quando o `client` não tem `url()`. |
| `prefix` | `string` | `"/sse"` | Prefixo do router, relativo ao `baseURL` do cliente. |
| `ticketParam` | `string` | `"ticket"` | Nome do query param do ticket. |
| `shouldRetryUrl` | `(error) => boolean` | `isRetriableTicketError` | Decide se a falha ao pedir o ticket merece nova tentativa. |

A versão imperativa recebe as mesmas opções:

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
import { createTicketEventStream } from 'tempest-react-native-sdk/sse';

const api = createApiClient({ baseURL: 'https://api.example.com' });

export function startAlertStream(userId: () => string | null) {
  return createTicketEventStream<{ message: string }>({
    client: api,
    prefix: '/sse',
    sessionKey: userId,
    onMessage: ({ data }) => console.log(data.message),
  });
}
```

### Quando o ticket é recusado: `isRetriableTicketError`

`isRetriableTicketError(error)` devolve `true` para falha de rede, timeout, `408`,
`425`, `429` e `5xx`, e `false` para `401`/`403` e o resto: uma recusa de sessão não
melhora com backoff. Nesse caso o stream para em `"error"` e `onUrlError` é chamado.
Passe seu próprio `shouldRetryUrl` para outra política.

"Falha de rede" inclui o `TypeError` cru do `fetch` (`Network request failed`) que o
`createApiClient` repassa quando o celular está sem sinal: o stream vai para `"closed"`
e pede um ticket novo no próximo backoff, em vez de parar. O timeout do
`createApiClient` (um `TempestApiError` de `status: 0`) também reconecta. Em todo caso o
`onUrlError` é chamado a cada falha, mesmo as que reconectam.

!!! info "Diferença do web"
    No web o stream segue sozinho a sessão de um cliente do `createTempestAuth`. No
    native essa ligação automática não existe: passe `sessionKey` (`auth.sessionKey` do
    `createTempestAuth`, ou o id do usuário logado) em todo stream que carrega dados de um usuário, para que uma troca de
    conta descarte os frames da sessão anterior.

!!! warning "Resposta sem `ticket` para o stream"
    Se `POST <prefix>/ticket` responder sem um campo `ticket` string (ou com string
    vazia), a função de URL lança um `TypeError` de nome `TicketResponseError`. Ele passa
    por `onUrlError`, mas o `isRetriableTicketError` o separa do `TypeError` de rede e
    devolve `false`: é um problema de contrato do backend, que backoff não resolve, e o
    stream para em `status: "error"`.

## Frame que não é JSON e validação com `schema`

Por padrão, `data` é decodificado como JSON; se não for JSON válido, o texto cru é
entregue. Com `onParseError`, frame inválido passa a ser **descartado** e reportado.
Para validar a forma do payload, passe um `schema` (zod, valibot, ArkType, qualquer
coisa com Standard Schema ou `.safeParse`). O schema precisa ser síncrono:

```tsx
import { z } from 'zod';

import { useEventStream } from 'tempest-react-native-sdk/hooks';

const progressSchema = z.object({ jobId: z.string(), percent: z.number() });

export function useJobProgress(url: string) {
  return useEventStream<z.infer<typeof progressSchema>>(url, {
    schema: progressSchema,
    onValidationError: (issues, raw) => console.warn('frame recusado', issues, raw),
  });
}
```

!!! tip
    Declare o schema **fora** do componente: as opções são lidas quando o stream
    abre.

## Status

`EventStreamStatus` é `'idle' | 'connecting' | 'open' | 'closed' | 'error'`, os
mesmos valores do SDK web. `"closed"` aparece entre tentativas de reconexão e depois de
`close()`; `"error"` só quando as tentativas acabaram ou a falha não merece retry.

## Recapitulando

- `createEventStream(url, options)` abre o stream e devolve `{ close, reconnect, status }`.
- `useEventStream` (de `/hooks`) faz o mesmo com o ciclo de vida do componente.
- Mande `Authorization` direto em `headers`: no native não há a limitação do
  `EventSource`.
- Contra o `tempest-fastapi-sdk`, use `createTicketEventStream`/`useTicketEventStream`,
  que pedem um ticket novo por conexão e reconectam quando o pedido do ticket falha na
  rede; `401`/`403` ou resposta sem `ticket` param em `"error"`.
- Passe `sessionKey` em streams com dados de usuário.
- Para enviar mensagens também, vá de [WebSocket](websocket.md); com o app fechado, de
  [push](push.md).
