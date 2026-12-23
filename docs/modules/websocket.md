# WebSocket (`/ws`)

WebSocket é o canal **bidirecional**: o servidor empurra eventos e o app envia
mensagens pela mesma conexão. Serve para chat, presença, colaboração, sinalização de
chamadas ([WebRTC](webrtc.md)) e jogos. Se o app só recebe, [SSE](sse.md) é mais simples.

```tsx
import { createWebSocket, useWebSocket } from 'tempest-react-native-sdk/ws';
```

## Instalação

```bash
npx expo install expo-network
```

O socket em si é o `WebSocket` global do React Native, que existe em todas as
plataformas. O `expo-network` é usado para saber se o aparelho está offline e pausar as
reconexões até a rede voltar (`waitForOnline`). Funciona no **Expo Go**.

!!! info "`expo-network` é opcional"
    O `/ws` não importa `expo-network` no topo do módulo: ele só é carregado quando
    `waitForOnline` está ligado (o padrão), no Android/iOS. Com `waitForOnline: false`, ou
    só na web, o pacote não é necessário. Sem ele e com `waitForOnline` ligado, o aparelho
    conta como sempre online (as reconexões seguem só o backoff) e um build de
    desenvolvimento avisa uma vez com `console.warn`.

!!! info "Diferença do web"
    - No web, offline é lido de `navigator.onLine`, que não existe no Android/iOS. Lá o
      SDK lê o `expo-network`; na web (react-native-web) continua usando as APIs do
      navegador.
    - Payloads são `string | ArrayBuffer | ArrayBufferView | Blob`
      (`WebSocketPayload`), o que o socket do React Native aceita.
    - Os eventos são os do React Native (`WebSocketMessageEvent`,
      `WebSocketCloseEvent`).
    - O React Native às vezes reporta `wasClean` como `undefined`; o SDK trata isso
      como fechamento sujo e reconecta.

## Quando usar

- Chat e presença ("fulano está digitando").
- Sinalização de chamadas de áudio/vídeo (offer/answer/ICE do [WebRTC](webrtc.md)).
- Qualquer fluxo em que o app também fala com o servidor em tempo real.

## API imperativa: `createWebSocket`

Abre a conexão na hora e devolve um controlador que sobrevive a rede ruim:

```tsx
import { createWebSocket, type WebSocketController } from 'tempest-react-native-sdk/ws';

interface ChatEvent {
  type: 'message' | 'typing';
  roomId: string;
  text?: string;
}

export async function connectChat(
  token: string,
  onEvent: (event: ChatEvent) => void
): Promise<WebSocketController> {
  const socket = createWebSocket<ChatEvent>(`wss://api.example.com/ws/chat?token=${token}`, {
    silenceTimeout: 75_000,
    queueWhileClosed: true,
    onMessage: ({ data }) => onEvent(data),
    onReconnecting: (attempt, total) => console.log(`tentativa ${attempt}/${total}`),
    onReconnected: () => socket.send(JSON.stringify({ type: 'resync' })),
    onLost: (reason) => console.warn(reason === 'rejected' ? 'Acesso negado' : 'Sem conexão'),
  });
  await socket.opened;
  return socket;
}
```

O controlador (`WebSocketController`):

| Membro | Tipo | Descrição |
| --- | --- | --- |
| `send(payload)` | `(payload: WebSocketPayload) => boolean` | Envia pela conexão atual. Devolve `false` se não está aberta (e não foi para a fila). |
| `close(code?, reason?)` | `(code?: number, reason?: string) => void` | Fecha e para de reconectar. Descarta a fila. |
| `reconnect()` | `() => void` | Reconecta na hora, zerando o contador de tentativas. |
| `setSilenceTimeout(ms)` | `(ms: number) => void` | Muda o watchdog de silêncio em tempo de execução; `0` desliga. |
| `opened` | `Promise<void>` | Resolve na primeira abertura; rejeita com `WebSocketOpenError` se a conexão for perdida (ou fechada) antes de abrir. |
| `status` | `WebSocketStatus` | Status atual (somente leitura). |

Quando nunca chega a abrir, o `opened` rejeita com `WebSocketOpenError`, um `Error` cujo
`code` (igual à `message`) diz o motivo: `'websocket_closed'` (`close()` antes de abrir),
`'websocket_rejected'` (código `4400`–`4499`) ou `'websocket_exhausted'` (tentativas
esgotadas):

```tsx
import { createWebSocket, WebSocketOpenError } from 'tempest-react-native-sdk/ws';

export async function connect(url: string): Promise<boolean> {
  const socket = createWebSocket(url);
  try {
    await socket.opened;
    return true;
  } catch (error) {
    if (error instanceof WebSocketOpenError && error.code === 'websocket_rejected') {
      console.warn('Acesso negado');
    }
    return false;
  }
}
```

### Opções

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `protocols` | `string \| string[]` | — | Subprotocolos repassados ao construtor. |
| `maxRetries` | `number` | `10` | Máximo de reconexões. `0` desliga. |
| `initialBackoff` | `number` | `1000` | Primeira espera (ms); dobra a cada tentativa. |
| `maxBackoff` | `number` | `30000` | Teto da espera (ms). |
| `jitter` | `number` | `0.3` | Fração aleatória (0 a 1) somada a cada espera. |
| `handshakeTimeout` | `number` | `8000` | Quanto um handshake pode ficar em `CONNECTING` antes de ser abandonado (ms). `0` desliga. |
| `silenceTimeout` | `number` | `0` | Silêncio tolerado numa conexão aberta antes de considerá-la morta (ms). Use ~2,5× o intervalo de ping do servidor. |
| `waitForOnline` | `boolean` | `true` | Suspende as tentativas enquanto o aparelho está offline. No Android/iOS lê o `expo-network`, carregado só quando ligado. |
| `pingInterval` | `number` | `0` | Intervalo de ping do cliente (ms). Deixe desligado contra o `tempest-fastapi-sdk`, que pinga ele mesmo. |
| `pingPayload` | `WebSocketPayload` | `'{"type":"ping"}'` | Payload de cada ping. |
| `respondToPing` | `boolean` | `true` | Responde a um `{"type":"ping"}` do servidor com `pongPayload`. |
| `pongPayload` | `WebSocketPayload` | `'{"type":"pong"}'` | Resposta ao ping do servidor. |
| `queueWhileClosed` | `boolean` | `false` | Guarda o que for enviado com a conexão fechada e envia ao reabrir. |
| `maxQueuedMessages` | `number` | `100` | Tamanho máximo da fila; o mais antigo sai primeiro. |
| `getPrincipal` | `() => string \| number \| null \| undefined` | — | Quem está logado agora. Um item da fila só é enviado se o mesmo usuário ainda estiver logado. |
| `parser` | `(raw: string) => T` | JSON com fallback para texto | Decodifica cada frame. |
| `onParseError` | `(error, raw) => void` | — | Frame não era JSON e não há `parser`: descartado. |
| `schema` | `SchemaLike<T>` | — | Schema síncrono que todo frame precisa satisfazer. |
| `onValidationError` | `(issues, raw) => void` | — | O `schema` recusou o frame. |
| `onOpen` | `(event) => void` | — | A conexão abriu. |
| `onMessage` | `(message: WebSocketMessage<T>) => void` | — | Um frame foi entregue (`{ data, raw }`). |
| `onClose` | `(event: WebSocketCloseEvent) => void` | — | A conexão fechou. |
| `onError` | `(event) => void` | — | O socket reportou erro. |
| `onStatusChange` | `(status) => void` | — | O status mudou. |
| `onReconnecting` | `(attempt, total) => void` | — | Uma nova tentativa foi agendada (`attempt` começa em 1). |
| `onReconnected` | `() => void` | — | Voltou depois de pelo menos uma tentativa. Refaça as inscrições aqui. |
| `onLost` | `(reason: WebSocketLostReason) => void` | — | Não haverá mais tentativas: `"rejected"` ou `"exhausted"`. |

### Falhas que não disparam evento

Numa rede móvel ruim, o socket às vezes **trava** em vez de falhar: nenhum
`onclose`, nenhum `onerror`. Duas proteções cobrem isso:

- `handshakeTimeout` (padrão 8 s): o handshake que não termina é abandonado e
  tentado de novo.
- `silenceTimeout` (desligado por padrão): uma conexão aberta sem receber nenhum frame
  nesse tempo é dada como morta. Qualquer frame recebido rearma o relógio.

### Reconectar ou não: `isRejectionCloseCode` e `HEARTBEAT_CLOSE_CODE`

| Fechamento | O que acontece |
| --- | --- |
| Sujo (`1006`, `wasClean` falso ou ausente) | Reconecta. |
| Limpo `1001`, `1011`, `1012`, `1013` | Reconecta (servidor temporariamente indisponível). |
| `4408` (`HEARTBEAT_CLOSE_CODE`) | Reconecta: é o heartbeat do `tempest-fastapi-sdk` vencendo, falha do link. |
| `4400`–`4499` exceto `4408` | Para com `onLost("rejected")`: o servidor recusou o cliente (sala inválida, não autorizado, proibido, cheia). |
| Limpo `1000` depois de abrir | Fecha sem reconectar. |
| Limpo antes de abrir | `onLost("rejected")`. |
| Tentativas esgotadas | `onLost("exhausted")`. |

`isRejectionCloseCode(code)` é a mesma regra, exportada para a sua UI:

```tsx
import { HEARTBEAT_CLOSE_CODE, isRejectionCloseCode } from 'tempest-react-native-sdk/ws';

export function describeClose(code: number): string {
  if (code === HEARTBEAT_CLOSE_CODE) return 'Conexão instável, reconectando…';
  if (isRejectionCloseCode(code)) return 'O servidor recusou a conexão.';
  return 'Conexão encerrada.';
}
```

!!! tip "Reconectando não é erro"
    Entre tentativas o status é `"closed"`, não `"error"`. Mostre um aviso discreto
    ("reconectando…") com `onReconnecting` e reserve a tela de erro para `onLost`.

### A fila e a troca de usuário

Com `queueWhileClosed`, o que for enviado com a conexão caída fica numa fila e sai ao
reabrir. Se o usuário fizer logout e outro entrar antes disso, a mensagem do primeiro
**não** pode sair na sessão do segundo: passe `getPrincipal` (um id estável e não
secreto) e o SDK descarta os itens de outro usuário.

!!! warning
    `close()` descarta a fila inteira. Um item que não coube (`maxQueuedMessages`)
    some sem aviso: a fila é para rajadas curtas, não para trabalho offline. Para isso,
    veja o [Offline](offline.md).

## Hook: `useWebSocket`

Abre o socket enquanto o componente está montado e `enabled`, e fecha ao desmontar:

```tsx
import { useState } from 'react';
import { Button, FlatList, Text, View } from 'react-native';

import { useWebSocket } from 'tempest-react-native-sdk/ws';

interface ChatMessage {
  id: string;
  author: string;
  text: string;
}

export function ChatRoom({ roomId, userId }: { roomId: string; userId: string | null }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const { status, send } = useWebSocket<ChatMessage>(`wss://api.example.com/ws/rooms/${roomId}`, {
    enabled: userId !== null,
    queueWhileClosed: true,
    getPrincipal: () => userId,
    onMessage: ({ data }) => setMessages((current) => [...current, data]),
  });

  return (
    <View style={{ flex: 1 }}>
      <Text>{status === 'open' ? 'Online' : 'Reconectando…'}</Text>
      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <Text>{item.author}: {item.text}</Text>}
      />
      <Button title="Acenar" onPress={() => send(JSON.stringify({ text: '👋' }))} />
    </View>
  );
}
```

Aceita todas as opções do `createWebSocket` (menos `onStatusChange`), mais
`enabled` (padrão `true`). Uma `url` vazia também mantém o hook parado.

Retorna `{ status, lastMessage, send, reconnect, setSilenceTimeout }`.

!!! tip "O que reabre a conexão"
    Callbacks são lidos por ref: arrow inline **não** reabre o socket. As opções que
    moldam a conexão (`protocols`, `maxRetries`, `initialBackoff`, `maxBackoff`,
    `jitter`, `handshakeTimeout`, `silenceTimeout`, `waitForOnline`, `pingInterval`,
    `respondToPing`, `queueWhileClosed`, `maxQueuedMessages`) reabrem quando mudam.
    `schema` é lido ao abrir: declare-o fora do componente.

!!! warning "`lastMessage` é um retrato"
    Frames que chegam no mesmo tick colapsam num só `lastMessage`. Para ver todos (um
    chat, por exemplo), acumule no `onMessage`, como no exemplo.

## Validar o frame com `schema`

```tsx
import { z } from 'zod';

import { useWebSocket } from 'tempest-react-native-sdk/ws';

const presenceSchema = z.object({ userId: z.string(), online: z.boolean() });

export function usePresence(url: string) {
  return useWebSocket<z.infer<typeof presenceSchema>>(url, {
    schema: presenceSchema,
    onValidationError: (issues) => console.warn('frame inválido', issues),
  });
}
```

O ping do servidor (`{"type":"ping"}`) é respondido mesmo que o `schema` o recuse, e
nesse caso não chega no `onValidationError`.

## Status

`WebSocketStatus` é `'idle' | 'connecting' | 'open' | 'closing' | 'closed' | 'error'`.
`"closed"` aparece entre tentativas; `"error"` só depois de `onLost`.

## Recapitulando

- `createWebSocket(url, options)` devolve `{ send, close, reconnect, setSilenceTimeout, opened, status }`.
- `useWebSocket` faz o mesmo preso ao componente; callbacks inline não reabrem.
- Backoff com jitter, `handshakeTimeout` e `silenceTimeout` cobrem a rede móvel que
  trava sem avisar; `waitForOnline` espera a rede voltar (via `expo-network`).
- Códigos `4400`–`4499` (menos `4408`) param com `onLost("rejected")`.
- `queueWhileClosed` + `getPrincipal` para não vazar mensagem entre usuários.
- Precisa só receber? [SSE](sse.md). Vai fazer chamada de vídeo? [WebRTC](webrtc.md).
