# Logger

`createLogger` cria um logger estruturado com níveis (`debug` < `info` < `warn` < `error`),
namespaces aninhados e **sinks** plugáveis: o console no desenvolvimento, o Sentry ou um
coletor remoto em produção. A API é a mesma do `tempest-react-sdk`.

```tsx
import { createLogger, consoleSink } from 'tempest-react-native-sdk/logger';
```

O subpath não pede nenhuma dependência opcional: é TypeScript puro.

!!! info "Logger ≠ telemetria"
    O logger serve para **diagnóstico técnico** (estado, tentativa, falha). Evento de
    produto (`signup`, `purchase`) e exceção que precisa chegar num painel vão pela
    [telemetria](telemetry.md), que tem adapters próprios.

## Primeiro logger

```tsx title="src/lib/log.ts"
import { createLogger } from 'tempest-react-native-sdk/logger';

export const log = createLogger({ level: __DEV__ ? 'debug' : 'warn' });

log.debug('tela montada');
log.info('pedido criado', { orderId: 42 });
log.warn('cache expirado', { key: 'orders' });
log.error('falha ao sincronizar', { attempt: 3 });
```

Cada chamada recebe a mensagem e, opcionalmente, um objeto de contexto. O que fica abaixo
do `level` é descartado **antes** de chegar a qualquer sink.

### `createLogger(options?)`

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `level` | `'debug' \| 'info' \| 'warn' \| 'error'` | `'info'` | Nível mínimo que chega aos sinks |
| `sinks` | `LoggerSink[]` | `[consoleSink]` | Para onde cada entrada vai, na ordem |
| `namespace` | `string` | nenhum | Prefixo `[namespace]` aplicado à mensagem |

O retorno é um `Logger`: `debug`, `info`, `warn`, `error` (todos
`(message, context?) => void`) e `child(namespace)`.

!!! tip "Onde aparece no React Native"
    O `consoleSink` escreve em `console.*`. No Android e no iOS o Metro repassa isso ao
    terminal onde o `npx expo start` roda; no web vai para o console do navegador. `debug`
    usa `console.log`, porque alguns runtimes escondem `console.debug`.

## Namespaces com `child`

`child(ns)` devolve um logger com o mesmo nível e os mesmos sinks, prefixando a
mensagem. Filhos de filhos juntam os nomes com `:`.

```tsx
import { createLogger } from 'tempest-react-native-sdk/logger';

const log = createLogger({ level: 'debug' });
const syncLog = log.child('sync');
const uploadLog = syncLog.child('upload');

syncLog.info('iniciando');
uploadLog.warn('chunk reenviado', { offset: 1024 });
```

As linhas saem como `[sync] iniciando` e `[sync:upload] chunk reenviado`.

## Sinks próprios

Um sink é só uma função `(entry: LogEntry) => void`. A `LogEntry` carrega:

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `level` | `LogLevel` | Nível da chamada |
| `message` | `string` | Mensagem, já com o prefixo do namespace |
| `context` | `Record<string, unknown> \| undefined` | O objeto passado na chamada |
| `timestamp` | `number` | `Date.now()` no momento da chamada |

Para gravar no console **e** mandar para um coletor, combine sinks no array:

```tsx
import { consoleSink, createLogger, type LoggerSink } from 'tempest-react-native-sdk/logger';

const remoteSink: LoggerSink = (entry) => {
  if (entry.level !== 'error') return;
  void fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/logs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  }).catch(() => undefined);
};

export const log = createLogger({ level: 'info', sinks: [consoleSink, remoteSink] });
```

!!! warning "Um sink que lança não derruba o app"
    Cada sink roda dentro de um `try/catch`: se um lançar, o erro é engolido e os sinks
    seguintes recebem a entrada mesmo assim. Uma `Promise` rejeitada, porém, não é
    capturada por esse `try` — trate o `.catch` dentro do próprio sink, como acima.

### Sink para o Sentry

```tsx
import * as Sentry from '@sentry/react-native';
import { createLogger, type LoggerSink } from 'tempest-react-native-sdk/logger';

const sentrySink: LoggerSink = (entry) => {
  Sentry.addBreadcrumb({
    level: entry.level === 'warn' ? 'warning' : entry.level,
    message: entry.message,
    data: entry.context,
  });
};

export const log = createLogger({ sinks: [sentrySink] });
```

O `@sentry/react-native` não é dependência do SDK: instale-o só se usar.

## Logando as requisições HTTP

O `createApiClient` aceita um `logger` com `debug` e `warn` (`ApiClientLogger`), e o
`Logger` daqui encaixa direto. Veja [HTTP](http.md).

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
import { createLogger } from 'tempest-react-native-sdk/logger';

const log = createLogger({ level: 'debug' });

export const api = createApiClient({
  baseURL: process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8000',
  logger: log.child('http'),
});
```

## Logs em tempo real (buffer + overlay in-app)

Em desenvolvimento no Expo, ficar alternando entre o aparelho e o terminal do Metro atrasa
o diagnóstico. `createLogBuffer` guarda as últimas entradas num *ring buffer* em memória,
e `LogOverlay` / `LogViewer` exibem tudo ao vivo dentro do próprio app com filtro por
nível, busca por texto, limpeza, contexto JSON expansível e botão opcional de cópia.

```tsx title="src/lib/log.ts"
import {
  consoleSink,
  createBufferSink,
  createLogBuffer,
  createLogger,
} from 'tempest-react-native-sdk/logger';

export const logBuffer = createLogBuffer({ maxEntries: 500 });

export const log = createLogger({
  level: __DEV__ ? 'debug' : 'warn',
  sinks: [consoleSink, createBufferSink(logBuffer)],
});
```

Monte o `LogOverlay` na raiz do app em desenvolvimento. O botão flutuante usa os tokens
de tema (`neutralSolid`/`neutralOnSolid` com borda contrastante, ou
`dangerSolid`/`dangerOnSolid` quando houver `error`) e mostra o total de registros:

```tsx title="src/app/_layout.tsx"
import * as Clipboard from 'expo-clipboard';
import { LogOverlay } from 'tempest-react-native-sdk/logger';
import { logBuffer } from '../lib/log';

export default function RootLayout() {
  return (
    <>
      <Slot />
      <LogOverlay
        buffer={logBuffer}
        enabled={__DEV__}
        locale="pt-BR"
        buttonLabel="Abrir logs"
        onCopy={(text) => Clipboard.setStringAsync(text)}
      />
    </>
  );
}
```

### Textos, cópia e linhas longas

Os textos internos do `LogViewer` e do `LogOverlay` leem as chaves `tempest.logViewer.*`
do `I18nProvider` e também aceitam `locale` e `labels?: Partial<LogViewerLabels>`
(`copy`, `copied`, `clear`, `close`, `filterPlaceholder`, `empty`). Sem `locale`,
`labels` nem `I18nProvider`, os textos permanecem em inglês para compatibilidade com a
`0.4.0`.

- Ao tocar em copiar, o botão muda temporariamente para `copied` (~2 s) e limpa o timer ao
  fechar ou desmontar. Se `onCopy` lançar exceção, retornar `false` ou devolver uma
  `Promise` rejeitada/`false`, o estado de confirmação não é exibido.
- Mensagens com `>= 40` caracteres ou qualquer quebra de linha também podem ser expandidas ao tocar na
  linha, mesmo sem `context`, com quebra de palavras sem overflow horizontal.

Para uma tela customizada de diagnóstico, use `useLogEntries(buffer, filter)` diretamente
— o hook usa `useSyncExternalStore` e atualiza a UI sem efeito manual:

```tsx
import { useLogEntries } from 'tempest-react-native-sdk/logger';

const errors = useLogEntries(logBuffer, { level: 'error', namespace: 'sync' });
```

## Streaming em tempo real (WebSocket e HTTP)

Para enviar logs ao vivo para um servidor local ou coletor remoto sem travar o app:

```tsx
import {
  consoleSink,
  createBufferSink,
  createHttpLogSink,
  createLogBuffer,
  createLogger,
  createWebSocketLogSink,
} from 'tempest-react-native-sdk/logger';

const logBuffer = createLogBuffer();

const wsSink = createWebSocketLogSink({
  url: 'ws://10.0.2.2:9090/logs',
  enabled: __DEV__,
});

const httpSink = createHttpLogSink({
  url: 'https://api.example.com/logs',
  batchSize: 20,
  flushIntervalMs: 2000,
  enabled: !__DEV__,
});

export const log = createLogger({
  level: __DEV__ ? 'debug' : 'warn',
  sinks: [consoleSink, createBufferSink(logBuffer), wsSink.sink, httpSink.sink],
});
```

- `createWebSocketLogSink` enfileira mensagens enquanto está desconectado (limite
  `maxQueue`, padrão `200`), envia tudo ao abrir e reconecta automaticamente com *backoff*.
  Chame `wsSink.close()` ao desmontar ou encerrar.
- `createHttpLogSink` envia lotes `{ entries: LogEntry[] }` em `POST` quando atinge
  `batchSize` ou a cada `flushIntervalMs`. Chame `httpSink.flush()` / `httpSink.dispose()`
  quando necessário.
- Ambos aceitam `enabled: false` (vira *no-op* sem abrir socket nem timer) e `onError`
  para observar falhas sem nunca derrubar o app.

## Recapitulando

- `createLogger({ level, sinks, namespace })`; o padrão é `level: 'info'` com `consoleSink`.
- O que fica abaixo do `level` nunca chega aos sinks.
- `child(ns)` herda nível e sinks e prefixa `[pai:ns]`.
- Sink é `(entry: LogEntry) => void`; um sink que lança é isolado dos outros.
- `createLogBuffer` + `createBufferSink` + `LogOverlay`/`LogViewer` trazem console em tempo real dentro do app.
- `createWebSocketLogSink` e `createHttpLogSink` fazem streaming em tempo real com fila limitada e isolamento de erro.
- Para eventos de produto e exceções em painel, use a [telemetria](telemetry.md).
