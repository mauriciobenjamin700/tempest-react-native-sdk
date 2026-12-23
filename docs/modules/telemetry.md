# Telemetria

O módulo de telemetria separa o app do fornecedor de observabilidade. O código chama
sempre a mesma interface (`identify`, `track`, `captureException`) e um **adapter** decide
para onde vai: console, Sentry, PostHog ou a rota `/api/app-errors` de um backend Tempest.
Trocar de fornecedor não mexe em nenhuma tela. A API é a mesma do `tempest-react-sdk`.

```tsx
import { TelemetryProvider, useTelemetry } from 'tempest-react-native-sdk/telemetry';
```

O provider, os adapters de Sentry e PostHog e o `describeAppError` não pedem nada. O
relator de erros (`createAppErrorReporter`) e o `createDeviceFacts` usam três dependências
opcionais, cada uma carregada só quando existe:

| Pacote | Para quê | Sem ele |
| --- | --- | --- |
| `expo-network` | reenviar a fila quando a conexão volta | a fila só é enviada no próximo relato ou `flush()` |
| `expo-device` | o modelo do aparelho (`"iPhone 15 Pro"`) | Android usa o modelo do `Platform`; iOS cai em `iPhone`/`iPad` |
| `expo-crypto` | o `device_id` aleatório (UUID v4) | usa `crypto.randomUUID` se existir; senão, sem `device_id` |

```bash
npx expo install expo-network expo-device expo-crypto
```

## A interface

```tsx
import type {
  TelemetryAdapter,
  TelemetryEvent,
  TelemetryUser,
} from 'tempest-react-native-sdk/telemetry';

const events: TelemetryEvent[] = [];

/** Adapter de teste que guarda os eventos em memória. */
export const memoryAdapter: TelemetryAdapter = {
  identify: (_user: TelemetryUser | null) => undefined,
  track: (event) => {
    events.push(event);
  },
  captureException: () => undefined,
};
```

| Membro | Tipo | Descrição |
| --- | --- | --- |
| `init` | `() => void \| Promise<void>` | Opcional. Chamado quando o provider monta |
| `identify` | `(user: TelemetryUser \| null) => void` | Associa a sessão a um usuário; `null` desassocia |
| `track` | `(event: TelemetryEvent) => void` | Registra um evento de produto |
| `captureException` | `(error: unknown, context?) => void` | Reporta um erro com contexto opcional |
| `flush` | `() => Promise<void> \| void` | Opcional. Esvazia o que está na fila |

`TelemetryUser` tem `id?`, `email?`, `name?` e `traits?` (objeto livre: plano, papel,
região). `TelemetryEvent` tem `name` e `properties?`.

## Provider e `useTelemetry`

```tsx
import type { ReactNode } from 'react';

import {
  TelemetryProvider,
  consoleTelemetryAdapter,
  useTelemetry,
} from 'tempest-react-native-sdk/telemetry';
import { Button } from 'tempest-react-native-sdk/ui';

export function Telemetry({ children }: { children: ReactNode }) {
  return <TelemetryProvider adapter={consoleTelemetryAdapter}>{children}</TelemetryProvider>;
}

export function BuyButton({ productId }: { productId: string }) {
  const telemetry = useTelemetry();
  return (
    <Button
      label="Comprar"
      onPress={() =>
        telemetry?.track({ name: 'checkout.started', properties: { productId } })
      }
    />
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `adapter` | `TelemetryAdapter` | obrigatório | O backend de telemetria |
| `children` | `ReactNode` | obrigatório | A árvore |

- `init` roda ao montar; `flush` roda ao desmontar e quando o `adapter` muda. Crie o
  adapter fora do componente para não reiniciá-lo a cada render.
- `useTelemetry()` devolve `null` sem provider, então `telemetry?.track(...)` é ignorado em
  silêncio (útil em teste). Diferente dos hooks de [feature flags](feature-flags.md), que
  lançam.

`consoleTelemetryAdapter` escreve cada chamada no console (terminal do Metro no nativo).
Use em desenvolvimento antes de plugar o fornecedor real.

## Sentry

Passe o namespace do `@sentry/react-native` (o app instala e configura):

```tsx
import * as Sentry from '@sentry/react-native';

import { createSentryTelemetryAdapter } from 'tempest-react-native-sdk/telemetry';

export const sentryAdapter = createSentryTelemetryAdapter({
  sentry: Sentry,
  initOptions: { dsn: process.env.EXPO_PUBLIC_SENTRY_DSN },
});
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `sentry` | `SentryLike` | obrigatório | O SDK do Sentry |
| `initOptions` | `Record<string, unknown>` | nenhum | Repassado a `Sentry.init` quando o provider monta |
| `flushTimeout` | `number` | `2000` | Tempo máximo do `flush`, em ms |
| `breadcrumbCategory` | `string` | `'app'` | Categoria dos breadcrumbs criados por `track` |

| `TelemetryAdapter` | Sentry |
| --- | --- |
| `identify(user)` | `setUser` (`name` vira `username`; `traits` vão junto) |
| `track(event)` | `addBreadcrumb` com nível `info` |
| `captureException(err, ctx)` | `captureException(err, { extra: ctx })` |
| `flush()` | `flush(flushTimeout)` |

!!! tip "Inicialize o Sentry cedo"
    O `init` do adapter só roda quando o `TelemetryProvider` monta, depois do primeiro
    render. Para capturar crash da inicialização, chame `Sentry.init` no topo do layout raiz
    e não passe `initOptions`.

## PostHog

```tsx
import PostHog from 'posthog-react-native';

import { createPostHogTelemetryAdapter } from 'tempest-react-native-sdk/telemetry';

const posthog = new PostHog(process.env.EXPO_PUBLIC_POSTHOG_KEY ?? '');

export const posthogAdapter = createPostHogTelemetryAdapter({ posthog });
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `posthog` | `PostHogLike` | obrigatório | O cliente PostHog |
| `init` | `{ apiKey: string; options?: Record<string, unknown> }` | nenhum | Quando presente, o provider chama `posthog.init(apiKey, options)` ao montar |

| `TelemetryAdapter` | PostHog |
| --- | --- |
| `identify(user)` | `identify(user.id, { email, name, ...traits })`; `null` chama `reset()`; usuário sem `id` é ignorado |
| `track(event)` | `capture(name, properties)` |
| `captureException(err, ctx)` | `captureException` se o cliente tiver; senão um evento `$exception` |

!!! info "Diferença do web: sem `init` no nativo"
    O `posthog-react-native` se inicializa no construtor. Omita `init`; ele existe para o
    `posthog-js`.

## Erros do app para o backend Tempest

`createAppErrorReporter` é a metade cliente do módulo `app_errors` do
`tempest-fastapi-sdk`: manda erros para `POST /api/app-errors` e **sobrevive a períodos
offline**, que é quando erro de campo acontece. Cada erro é descrito
(`describeAppError`), carimbado com os dados do aparelho daquele momento, ajustado aos
limites das colunas do backend e posto numa fila antes de ir para a rede.

```tsx title="src/lib/appErrors.ts"
import {
  createAppErrorReporter,
  createAppErrorTelemetryAdapter,
  createDeviceFacts,
} from 'tempest-react-native-sdk/telemetry';

declare function currentAccessToken(): string | null;
declare function currentUserId(): string | null;

export const reporter = createAppErrorReporter({
  endpoint: `${process.env.EXPO_PUBLIC_API_URL}/api/app-errors`,
  getToken: () => currentAccessToken(),
  getPrincipal: () => currentUserId(),
  device: createDeviceFacts({ appVersion: '1.4.0' }),
});

export const appErrorAdapter = createAppErrorTelemetryAdapter({ reporter });

reporter.report(new Error('crop failed'), { step: 'crop', size: 0 });
```

!!! info "Onde a fila fica"
    No web a fila vai para o `localStorage`. No Android e no iOS, sem `storage`, ela vai
    para o AsyncStorage: é lida em segundo plano e o que ficou do último uso é enviado
    assim que a leitura termina. Se o módulo nativo do AsyncStorage não estiver no build,
    a fila fica em memória (sobrevive a um período offline, **não a reiniciar o app**) e
    um `console.warn` avisa uma vez em desenvolvimento. `storage: null` força memória sem
    aviso; qualquer `StorageAdapter` (o `createExpoStorage()` da raiz do pacote, um
    armazenamento criptografado) substitui o padrão.

!!! warning "`endpoint` é a URL completa"
    No nativo não há origem implícita: `'/api/app-errors'` sozinho não funciona. Use
    `${API_URL}/api/app-errors`.

### Opções de `createAppErrorReporter`

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `endpoint` | `string` | obrigatório | URL completa da rota |
| `getToken` | `() => string \| null \| undefined \| Promise<…>` | nenhum | Token atual. A rota é pública: erro antes do login vai anônimo |
| `getPrincipal` | `() => string \| number \| null \| undefined` | nenhum | Id estável de quem está logado, lido no momento do relato |
| `foreignReports` | `'anonymous' \| 'drop'` | `'anonymous'` | O que fazer com relato que não pode sair com o token atual |
| `device` | `() => AppErrorDeviceSchema` | nenhum | Dados do aparelho, lidos no momento do relato |
| `storage` | `AppErrorQueueStorage \| StorageAdapter \| null` | `localStorage` no web, AsyncStorage no nativo | Onde a fila persiste; `null` força memória |
| `storageKey` | `string` | `'tempest:app-errors'` | Chave da fila |
| `maxEntries` | `number` | `50` | Máximo de relatos distintos; o mais antigo sai |
| `fetch` | `typeof fetch` | o `fetch` global | Para testes ou um cliente próprio |
| `autoFlush` | `boolean` | `true` | Envia a cada relato e quando a conexão volta |

### O que acontece com a fila

| Resposta | Efeito |
| --- | --- |
| 2xx | sai da fila |
| 429 | fica; o envio pausa pelo `Retry-After` e retoma sozinho |
| 5xx, 408, falha de rede | fica; o próximo relato, a reconexão ou um `flush()` tenta de novo |
| outro 4xx | é descartado: o backend sempre recusaria esse corpo |

Relatos idênticos enquanto esperam são somados numa entrada (`count`). A reconexão é
detectada pelo `expo-network`, no lugar do evento `online` do navegador.

### O reporter

| Membro | Descrição |
| --- | --- |
| `report(error, context?)` | Põe o erro na fila e tenta enviar. Nunca lança |
| `flush()` | Esvazia a fila agora e devolve `AppErrorFlushResult` (`sent`, `dropped`, `pending`, `retryAfterMs`). Chamadas simultâneas compartilham a mesma execução |
| `pending()` | As entradas na fila (`AppErrorQueueEntry[]`), da mais antiga para a mais nova |
| `clear()` | Apaga a fila, para um `flush` em andamento antes do próximo envio e descarta relatos esperando um token assíncrono |
| `dispose()` | Remove o listener de conexão e o timer de nova tentativa |

### Logout e de quem é cada relato

Cada relato guarda uma impressão digital de mão única do token vigente quando foi criado
(nunca o token). Na hora de enviar, o `Authorization` só vai se o token atual for **o
mesmo**: um erro que a pessoa A teve offline nunca sai com o token da pessoa B.

- Com `foreignReports: 'anonymous'` (padrão), o relato que não pode ir com o token atual
  sai sem `Authorization` e sem `device_id`. A atribuição se perde, mas nunca vai para a
  pessoa errada. Isso vale também para os relatos da própria pessoa antes de um refresh.
- Com `foreignReports: 'drop'`, todo relato que não se prova da pessoa logada agora é
  descartado. **Exige `getPrincipal`**: sem ele o reporter não distingue relato alheio de
  um refresh do próprio usuário e envia anônimo (em dev aparece um `console.warn`).
- Para apagar no logout o que foi registrado na sessão, chame `reporter.clear()`.

### Dados do aparelho: `createDeviceFacts`

Monta o getter `device` com plataforma, sistema, modelo, versão do app e um `device_id`
anônimo (UUID v4 aleatório; um valor salvo que não seja UUID v4 é trocado).

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `appVersion` | `string` | nenhum | Vai como `app_version` |
| `storage` | `StorageAdapter \| null` | AsyncStorage no nativo | Adição nativa. Onde o `device_id` fica entre aberturas do app; `null` força memória |
| `storageKey` | `string` | `'tempest:device-id'` | Chave do `device_id` |
| `platform` | `AppErrorPlatform` | `Platform.OS` | `'ios'`, `'android'`, `'web'` ou `'unknown'` |
| `clientHints` | `boolean` | ignorado | Só para paridade com o web |

| Plataforma | `os_version` | `device_model` |
| --- | --- | --- |
| Android | `Android <Release>` do `Platform.constants` | `Platform.constants.Model`, depois `expo-device` |
| iOS | `iOS <versão>` ou `iPadOS <versão>` | `expo-device` (`"iPhone 15 Pro"`), senão `iPhone`/`iPad` |
| Web | do user agent | do user agent |

!!! info "Onde o `device_id` fica"
    No nativo, sem `storage` o id vai para o AsyncStorage. Sem o módulo nativo do
    AsyncStorage (ou com `storage: null`) ele vive só em memória e cada abertura do app
    vira um aparelho novo; no primeiro caso um `console.warn` avisa uma vez em
    desenvolvimento. Como o armazenamento é assíncrono, o id salvo é adotado assim que é
    lido; relatos dos primeiros instantes podem sair com o id recém-criado.

O `device_id` só acompanha um relato enviado **com** `Authorization` quando há
`getToken`: um relato anônimo sai sem ele, para que o backend não o junte aos relatos
atribuídos do mesmo aparelho.

### O que vai no `message`: `describeAppError`

`describeAppError(error, context?)` transforma qualquer valor lançado no par `code` +
`message` que o backend guarda. A ordem segue o que vale mais quando o backend corta em
4000 caracteres: o cabeçalho (`Nome: mensagem`), a cadeia de `cause` (até 5 níveis, à
prova de ciclo), o contexto em JSON e, por último, o stack.

```tsx
import { describeAppError } from 'tempest-react-native-sdk/telemetry';

const { code, message } = describeAppError(
  new Error('upload falhou', { cause: new TypeError('Network request failed') }),
  { step: 'upload' }
);
```

`code` é o `name` do erro (`'Error'`, `'TypeError'`…). O corpo enviado segue
`AppErrorReportSchema` (`code`, `message` e os campos de `AppErrorDeviceSchema`); não há
`user_id`, que o backend tira do token.

### Com o `TelemetryProvider`

`createAppErrorTelemetryAdapter({ reporter })` liga o reporter ao provider:
`captureException` vira `reporter.report` e `flush` vira `reporter.flush`. `identify` e
`track` não fazem nada: o backend tira o usuário do token e a rota guarda erros, não
eventos de produto.

### Mais de um destino: `combineTelemetryAdapters`

O provider aceita um adapter só. Para mandar erros ao backend **e** eventos ao PostHog,
junte os adapters com `combineTelemetryAdapters`:

```tsx
import type { ReactNode } from 'react';

import PostHog from 'posthog-react-native';

import {
  combineTelemetryAdapters,
  createAppErrorReporter,
  createAppErrorTelemetryAdapter,
  createPostHogTelemetryAdapter,
  TelemetryProvider,
} from 'tempest-react-native-sdk/telemetry';

const posthog = new PostHog(process.env.EXPO_PUBLIC_POSTHOG_KEY ?? '');
const reporter = createAppErrorReporter({
  endpoint: `${process.env.EXPO_PUBLIC_API_URL}/api/app-errors`,
});

const adapter = combineTelemetryAdapters(
  createAppErrorTelemetryAdapter({ reporter }),
  createPostHogTelemetryAdapter({ posthog })
);

export function Telemetry({ children }: { children: ReactNode }) {
  return <TelemetryProvider adapter={adapter}>{children}</TelemetryProvider>;
}
```

Cada chamada vai para todos os adapters, na ordem dada. Um adapter que lança (ou cujo
`init`/`flush` rejeita) não impede os outros nem chega a quem chamou; em
desenvolvimento a falha aparece num `console.warn`. `init` e `flush` rodam em paralelo e
resolvem quando todos terminam.

## Ligando ao `ErrorBoundary`

```tsx
import type { ReactNode } from 'react';

import { ErrorBoundary } from 'tempest-react-native-sdk/error-boundary';
import { useTelemetry } from 'tempest-react-native-sdk/telemetry';
import { ErrorState } from 'tempest-react-native-sdk/ui';

export function ReportedBoundary({ children }: { children: ReactNode }) {
  const telemetry = useTelemetry();
  return (
    <ErrorBoundary
      onError={(error, info) =>
        telemetry?.captureException(error, { componentStack: info.componentStack })
      }
      fallback={({ error, reset }) => <ErrorState description={error.message} onRetry={reset} />}>
      {children}
    </ErrorBoundary>
  );
}
```

Monte o `ReportedBoundary` **dentro** do `TelemetryProvider`. Veja
[Error Boundary](error-boundary.md).

## Recapitulando

- Programe contra `TelemetryAdapter`; o provider faz `init` ao montar e `flush` ao
  desmontar.
- `useTelemetry()` devolve `null` sem provider; use `telemetry?.`.
- Sentry e PostHog recebem a instância que o app criou; no nativo o PostHog dispensa `init`.
- `createAppErrorReporter` enfileira erros para `/api/app-errors`; no nativo a fila e o
  `device_id` do `createDeviceFacts` ficam no AsyncStorage por padrão (memória, com aviso
  em desenvolvimento, sem o módulo nativo).
- O token só acompanha o relato criado sob ele; `foreignReports: 'drop'` exige
  `getPrincipal`; `clear()` no logout.
- Vários destinos num provider só: `combineTelemetryAdapters(...adapters)`.
- Para logs técnicos, use o [logger](logger.md).
