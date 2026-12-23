# HTTP

`tempest-react-native-sdk/http` é a camada de rede do app: um cliente `fetch` tipado com
token, refresh de sessão, retentativa, timeout e erros no formato do `tempest-fastapi-sdk`,
mais os uploads (com progresso, direto para o storage e retomável).

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
```

A API é a mesma do `tempest-react-sdk` web — os nomes, as opções e os erros batem —, então o
código de dados costuma ser compartilhável entre as duas plataformas. As diferenças existem
onde o React Native não tem o que o navegador tem (cookie da página, `navigator.onLine`,
`DOMException`), e cada uma está marcada nesta página.

## Instalação

O `/http` precisa do `expo-crypto` (gera o `X-Request-ID` e o `Idempotency-Key`; o Hermes
não tem `crypto.randomUUID`):

```bash
npx expo install expo-crypto
```

O upload retomável guarda o ponto de retomada no AsyncStorage. Se for usar
`createResumableUpload`, instale também:

```bash
npx expo install @react-native-async-storage/async-storage
```

!!! warning "Sem AsyncStorage, a retomada não sobrevive ao app fechar"
    Quando o módulo nativo do AsyncStorage não está instalado, o armazenamento padrão cai
    para um `Map` em memória, sem aviso. O upload continua funcionando, mas um app fechado
    no meio recomeça do zero.

!!! tip "Primeiro contato?"
    O tutorial [Dados com /http e /query](../tutorial/data.md) monta uma tela completa com
    este cliente e o `/query`. Esta página é a referência de cada peça.

## Quando usar

- Toda chamada à sua API passa por um `createApiClient`.
- Para validar a resposta contra um schema (zod, valibot…), combine com `parseResponse`.
- Para upload com barra de progresso, `uploadWithProgress`; direto para S3/MinIO com URL
  pré-assinada, `uploadPresignedPost`; arquivo grande que precisa sobreviver a queda de
  rede, `createResumableUpload`.
- Para mostrar um erro para a pessoa, `describeApiError`.

## `createApiClient`

Crie o cliente uma vez, num módulo próprio, e exporte a instância:

```tsx title="src/services/api.ts"
import { createApiClient } from 'tempest-react-native-sdk/http';

const session = { token: null as string | null, epoch: 0 };

export const api = createApiClient({
  baseURL: 'https://api.exemplo.com',
  prefix: '/api',
  getToken: () => session.token,
  getSessionEpoch: () => session.epoch,
  onUnauthorized: () => {
    session.token = null;
    session.epoch += 1;
  },
  timeout: 15_000,
  headers: { 'X-Client': 'mobile' },
});
```

!!! info "Use o `createTempestAuth` em vez de ligar à mão"
    `getToken`, `getSessionEpoch`, `refresh` e `onUnauthorized` são exatamente o que o
    `createTempestAuth` do `/auth` já configura. O exemplo acima mostra o contrato; num app
    real, prefira o cliente que ele devolve. Veja [Autenticação](auth.md).

### Opções (`ApiClientConfig`)

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `baseURL` | `string` | — (obrigatório) | URL absoluta da API. Pode ter caminho (`https://api.x.com/v1`). No Android/iOS, URL relativa lança `TypeError`. |
| `prefix` | `string` | — | Segmento aninhado em toda requisição (`'/api'`). Não é duplicado se o `path` já começar com ele. |
| `getToken` | `() => string \| null \| undefined` | — | Lido a cada requisição; quando devolve string, envia `Authorization: Bearer <token>`. |
| `getSessionEpoch` | `() => number` | — | Contador que muda a cada troca de sessão. Uma resposta que chega depois de a sessão mudar rejeita com `SessionSupersededError`. |
| `refresh` | `(context) => Promise<void>` | — | Num 401, o cliente aguarda o `refresh` (uma única chamada em voo, compartilhada) e repete a requisição **uma vez**. |
| `onUnauthorized` | `(response, context) => void \| Promise<void>` | — | Chamado quando a requisição termina sem autorização (401 sem `refresh`, `refresh` que falhou ou repetição que voltou 401). Use para deslogar. |
| `retry` | `boolean \| RetryOptions` | desligado | Retentativa com backoff exponencial. Veja [Retentativa](#retentativa). |
| `timeout` | `number \| null` | `15000` | Limite em ms por tentativa; `null` desliga. |
| `uploadTimeout` | `number \| null` | `300000` | Limite quando o `body` é um `FormData`. |
| `requestId` | `() => string` | id aleatório | Gera o `X-Request-ID` de cada requisição. |
| `logger` | `ApiClientLogger` | — | Recebe `debug` em cada sucesso e `warn` em cada falha, com `requestId` e duração. |
| `withCredentials` | `boolean` | `false` | Envia cookies (`credentials: 'include'`). |
| `headers` | `Record<string, string>` | — | Headers padrão, mesclados em toda requisição à origem da `baseURL`. |
| `fetcher` | `typeof fetch` | `fetch` global | Implementação alternativa (testes). |
| `trustedOrigins` | `readonly string[]` | — | Aceito por paridade; **ignorado no nativo** (veja abaixo). |
| `csrf` | `boolean \| Record<string, unknown>` | — | Aceito por paridade; **ignorado no nativo** (veja abaixo). |

!!! info "Diferença do web: `trustedOrigins` e `csrf`"
    No nativo, o token e os `headers` padrão só vão para a origem da `baseURL`; não há
    como liberar uma segunda origem no `createApiClient`. E não existe `document.cookie`
    no Android/iOS: em vez de ler o cookie `csrf_token`, o cliente captura o header
    `X-CSRF-Token` que o servidor manda na resposta e o devolve nas escritas seguintes,
    sozinho. As duas opções são aceitas (o mesmo código compila nas duas plataformas) e
    ignoradas.

### Métodos (`ApiClient`)

| Método | O que faz |
| --- | --- |
| `get<T>(path, options?)` | `GET`. |
| `post<T>(path, options?)`, `put`, `patch`, `delete` | O verbo correspondente; o corpo vai em `options.body`. |
| `request<T>(path, options?)` | Qualquer método, via `options.method`. |
| `blob(path, options?)` | Baixa a resposta como `Blob`. |
| `arrayBuffer(path, options?)` | Baixa a resposta como `ArrayBuffer`. |
| `upload<T>(path, formData, method?, options?)` | Envia um `FormData` (`'POST'` por padrão, ou `'PUT'`/`'PATCH'`), com o `uploadTimeout`. |
| `url(path, params?)` | A URL absoluta que uma requisição a `path` usaria, sem enviar nada e sem token. |
| `wsUrl(path, params?)` | O mesmo, com `http` → `ws` e `https` → `wss`. |

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';

const api = createApiClient({ baseURL: 'https://api.exemplo.com', prefix: '/api' });

type User = { id: number; name: string; email: string };

export async function examples(id: number): Promise<void> {
  const users = await api.get<User[]>('/users', { params: { page: 1, size: 20, active: true } });
  const created = await api.post<User>('/users', { body: { name: 'Ana', email: 'ana@x.com' } });
  await api.patch<User>(`/users/${id}`, { body: { name: 'Ana Maria' } });
  await api.delete<void>(`/users/${id}`);
  const pdf = await api.blob('/reports/42.pdf');
  const avatar = api.url('/users/42/avatar', { size: 128 });
  const socket = api.wsUrl('/trips/42/watch');
  console.log(users, created, pdf, avatar, socket);
}
```

As opções por requisição (`RequestOptions`, exportado pelo `/http` junto com o
`RetryOptions`, para tipar um helper seu sem copiar o formato):

```tsx
import { createApiClient, type RequestOptions } from 'tempest-react-native-sdk/http';

const api = createApiClient({ baseURL: 'https://api.exemplo.com' });

export function getWithTenant<T>(path: string, tenant: string, options: RequestOptions = {}): Promise<T> {
  return api.get<T>(path, { ...options, headers: { ...options.headers, 'X-Tenant': tenant } });
}
```

| Opção | Tipo | Descrição |
| --- | --- | --- |
| `body` | `unknown` | Serializado como JSON (com `Content-Type: application/json`), exceto `FormData`. |
| `params` | `Record<string, string \| number \| boolean \| null \| undefined>` | Query string. `null`/`undefined` são omitidos. |
| `headers` | `Record<string, string>` | Headers desta requisição. |
| `signal` | `AbortSignal \| null` | Cancela a requisição. |
| `timeout` | `number \| null` | Sobrescreve o `timeout` do cliente. |
| `retry` | `boolean \| RetryOptions` | Sobrescreve o `retry` do cliente. |
| `skipAuth` | `boolean` | Não envia o token. |
| `skipAuthRetry` | `boolean` | Não tenta `refresh` num 401. |
| `credentials` | `RequestCredentials` | Sobrescreve o `withCredentials`. |

!!! info "Diferença do web: campos de `RequestInit`"
    Dos campos de `RequestInit`, só `method`, `headers`, `signal` e `credentials` chegam ao
    transporte nativo. `cache`, `mode`, `redirect` e `integrity` são conceitos do `fetch`
    do navegador e são ignorados.

Como a resposta é lida:

- `204` resolve com `undefined`.
- `Content-Type: application/json` → objeto (corpo JSON vazio vira `{}`).
- `text/*` → `string`.
- Qualquer outro `Content-Type` → `Blob`. Sem `Content-Type` → `string`.
- As rotas públicas de auth (`/auth/login`, `/auth/refresh`, `/auth/recuperar-senha`,
  `/auth/redefinir-senha`) nunca levam o token: ali um 401 quer dizer credencial errada.

### Upload de um arquivo escolhido no aparelho

No Android/iOS, um arquivo entra no `FormData` como `{ uri, name, type }` — o formato que
`expo-image-picker` e `expo-document-picker` devolvem:

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';

const api = createApiClient({ baseURL: 'https://api.exemplo.com' });

type User = { id: number; name: string };

export async function uploadAvatar(uri: string): Promise<User> {
  const form = new FormData();
  form.append('file', { uri, name: 'avatar.jpg', type: 'image/jpeg' } as unknown as Blob);
  return api.upload<User>('/users/me/avatar', form, 'PUT');
}
```

!!! tip "Por que o `as unknown as Blob`?"
    O tipo de `FormData.append` vem do DOM e só aceita `string | Blob`. O React Native
    aceita o objeto `{ uri, name, type }` em tempo de execução, mas o TypeScript não sabe
    disso. O cast é o jeito padrão de dizer isso a ele.

### Refresh de sessão

Com `refresh`, um 401 dispara **uma** renovação (chamadas concorrentes esperam a mesma) e a
requisição é repetida uma vez. O `context` (`RequestAuthContext`) traz o `token` e o `epoch`
com que a requisição rejeitada saiu:

```tsx
import { createApiClient, type ApiClient, type ApiClientConfig } from 'tempest-react-native-sdk/http';
import { SessionSupersededError } from 'tempest-react-native-sdk/auth';

const session = { token: null as string | null, epoch: 0 };

const refreshingConfig: ApiClientConfig = {
  baseURL: 'https://api.exemplo.com',
  getToken: () => session.token,
  getSessionEpoch: () => session.epoch,
  refresh: async ({ epoch }) => {
    const tokens = await createApiClient({ baseURL: 'https://api.exemplo.com' }).post<{
      access_token: string;
    }>('/auth/refresh', { skipAuth: true });
    if (epoch !== session.epoch) throw new SessionSupersededError();
    session.token = tokens.access_token;
  },
  onUnauthorized: () => {
    session.token = null;
  },
};

export const client: ApiClient = createApiClient(refreshingConfig);
```

!!! warning "O `refresh` só repete uma vez"
    Se a repetição voltar 401 de novo, o cliente desiste, chama `onUnauthorized` e
    rejeita. Um `refresh` que resolve não prova que a sessão vale (token revogado,
    permissão retirada); sem esse corte o app ficaria num laço de 401.

!!! warning "`onUnauthorized` não deve fazer requisição"
    O trabalho dele é local: limpar store, storage e cache. Um `POST /auth/logout` ali sai
    com o token que o servidor acabou de recusar. Se o hook lançar, o erro é engolido (e
    vai para o `logger` como `warn`): quem chamou continua recebendo o 401 original. A
    exceção é `SessionSupersededError`, que é repassado.

!!! info "`SessionSupersededError`: a sessão mudou no meio"
    Quando `getSessionEpoch` muda entre a saída e a chegada de uma requisição que levou
    token — logout, ou logout seguido do login de outra conta —, a requisição rejeita com
    `SessionSupersededError` em vez de entregar dados (ou um 401) da sessão que acabou.
    Nesse caso **nem** `refresh` **nem** `onUnauthorized` são chamados: derrubar a sessão
    atual por um 401 da anterior seria um bug. A classe é exportada pelo `/auth`; trate-a
    com `isAbortLikeError` (abaixo).

### Retentativa

`retry` vem desligado. Ligado (`true` ou `RetryOptions`), o cliente repete com backoff
exponencial só o que pode dar certo na segunda vez: métodos idempotentes (`GET`, `HEAD`,
`OPTIONS`) que falharam com status `0`, `408`, `425`, `429` ou `5xx`. Um
`SessionSupersededError` nunca é repetido.

```tsx
import {
  createApiClient,
  generateIdempotencyKey,
  isApiError,
  isRetriableStatus,
  retry,
} from 'tempest-react-native-sdk/http';

const resilientApi = createApiClient({
  baseURL: 'https://api.exemplo.com',
  retry: { retries: 3, initialDelay: 500, maxDelay: 5_000 },
});

export async function retryExamples(controller: AbortController) {
  await resilientApi.post('/payments', {
    body: { amount: 100 },
    retry: {
      shouldRetry: (error) => isApiError(error) && isRetriableStatus(error.status),
    },
    headers: { 'Idempotency-Key': generateIdempotencyKey() },
  });
  return retry(() => resilientApi.get<{ url: string }>('/reports/latest'), {
    retries: 5,
    signal: controller.signal,
    onRetry: ({ attempt, delay }) => console.log(`tentativa ${attempt} em ${delay}ms`),
  });
}
```

`RetryOptions` (o mesmo objeto do `retry` do cliente e da função `retry`):

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `retries` | `number` | `3` | Total de tentativas, **contando a primeira**. `0`, negativo ou fração abaixo de 1 viram uma tentativa só. |
| `initialDelay` | `number` | `300` | Espera inicial em ms; dobra a cada tentativa. |
| `maxDelay` | `number` | `10000` | Teto da espera. |
| `respectRetryAfter` | `boolean` | `true` | Usa `error.retryAfter` (segundos, lido do header `Retry-After` pelo `createApiClient`) no lugar do backoff, limitado a `maxDelay`. |
| `shouldRetry` | `(error, attempt) => boolean` | veja abaixo | Decide se repete. |
| `onRetry` | `({ attempt, delay, error }) => void` | — | Chamado antes de cada espera. |
| `signal` | `AbortSignal` | — | Interrompe as esperas com um `AbortError`. |

O `shouldRetry` padrão da função `retry` repete qualquer erro que não tenha formato de
`ApiError` (falha de transporte) e, para os que têm, só os status de `isRetriableStatus`.

!!! warning "Repetir um `POST` exige `Idempotency-Key`"
    O cliente se recusa a repetir método não idempotente com o `shouldRetry` padrão. Para
    repetir uma escrita, passe um `shouldRetry` próprio **e** um `Idempotency-Key`
    (`generateIdempotencyKey()`), para o servidor não aplicar a operação duas vezes.

!!! note "`isRetriableStatus(status)`"
    `true` para `0` (nunca chegou), `408`, `425`, `429` e qualquer `>= 500`. É a regra única
    usada pelo cliente, pelo `retry` e pelo `shouldRetryQuery` do `/query`.

### Timeout e cancelamento

Cada tentativa tem o limite `timeout` (`15000` ms; `300000` ms para `FormData`). Estourado,
a requisição rejeita com `TempestApiError` de `status: 0`, que o `describeApiError` mostra
como "sem conexão". Um `signal` abortado rejeita com um erro de `name: 'AbortError'`:

```tsx
import { createApiClient, isAbortLikeError } from 'tempest-react-native-sdk/http';

const api = createApiClient({ baseURL: 'https://api.exemplo.com' });

export async function cancellable() {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), 2_000);
  try {
    return await api.get('/search', { params: { q: 'tênis' }, signal: controller.signal, timeout: null });
  } catch (error) {
    if (isAbortLikeError(error)) return null;
    throw error;
  }
}
```

!!! info "Diferença do web: sem `DOMException`"
    O Hermes não define `DOMException`, então o abort é um `Error` comum com
    `name: 'AbortError'`. Teste pelo nome (`isAbortLikeError`), nunca com
    `instanceof DOMException`.

### Log de requisição

`logger` recebe um `debug` por requisição que deu certo e um `warn` por falha, com
`requestId` e `ms`. O `createLogger` do [`/logger`](logger.md) serve direto:

```tsx
import { createApiClient, type ApiClientLogger } from 'tempest-react-native-sdk/http';
import { createLogger } from 'tempest-react-native-sdk/logger';

const apiLogger: ApiClientLogger = createLogger({ level: 'debug' });

export const loggedApi = createApiClient({ baseURL: 'https://api.exemplo.com', logger: apiLogger });
```

## Erros

### `TempestApiError`

Toda resposta não-2xx do `createApiClient`, do `uploadWithProgress` e do
`createResumableUpload` rejeita com um `TempestApiError` — um `Error` de verdade, com stack —
no formato do envelope do `tempest-fastapi-sdk`:

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `status` | `number` | Status HTTP; `0` quando a requisição estourou o timeout. |
| `detail` | `string` | Mensagem do servidor (`detail`/`message`). Um `422` do FastAPI vira `"campo: msg; campo: msg"`. Sem corpo útil, `"Erro <status>"`. |
| `code` | `string \| undefined` | Código programático do backend (`EMAIL_TAKEN`). |
| `requestId` | `string \| undefined` | `details.request_id`, ou o header `X-Request-ID`, ou o id que o cliente enviou. |
| `retryAfter` | `number \| undefined` | O header `Retry-After` em segundos (inteiro ou data HTTP); `undefined` sem header ou com valor ilegível. |
| `fields` | `Record<string, string> \| undefined` | Mensagem por campo, extraída do `422` ou de `field`/`details.field`. |
| `body` | `unknown` | O corpo original. |

```tsx
import { useState } from 'react';
import { Button, Text, View } from 'react-native';

import {
  createApiClient,
  describeApiError,
  isAbortLikeError,
  TempestApiError,
} from 'tempest-react-native-sdk/http';

const api = createApiClient({ baseURL: 'https://api.exemplo.com' });

export function SaveButton() {
  const [message, setMessage] = useState('');

  async function save() {
    try {
      await api.post('/orders', { body: { sku: 'ABC', qty: 1 } });
      setMessage('Pedido salvo!');
    } catch (error) {
      if (isAbortLikeError(error)) return;
      if (error instanceof TempestApiError && error.code === 'OUT_OF_STOCK') {
        setMessage('Produto esgotado.');
        return;
      }
      setMessage(describeApiError(error, 'Não foi possível salvar o pedido'));
    }
  }

  return (
    <View>
      <Button title="Salvar" onPress={() => void save()} />
      <Text>{message}</Text>
    </View>
  );
}
```

!!! tip "`retryAfter` comanda a espera da retentativa"
    Quando um `429` ou `503` chega com `Retry-After: 30`, o erro sai com `retryAfter: 30`
    e o `retry` do cliente (com `respectRetryAfter`, o padrão) espera esses 30 s, limitados
    a `maxDelay`, no lugar do backoff exponencial. Sem o header, vale o backoff.

### `isApiError` e os `fields` de validação

`isApiError(error)` é um type guard para o formato `ApiError` (`status` + `detail`): aceita
um `TempestApiError` e também um objeto simples com esses campos. Para levar os erros de um
`422` ao formulário, leia `fields`:

```tsx
import { isApiError } from 'tempest-react-native-sdk/http';

export function fieldErrors(error: unknown): Record<string, string> {
  if (isApiError(error) && error.status === 422) return error.fields ?? {};
  return {};
}
```

### `isAbortLikeError` — abort não é erro

`true` quando o `name` do erro é `AbortError`, `SessionSupersededError` ou
`ResumableUploadSupersededError`. Nos três casos ou a pessoa pediu para parar, ou ela não é
mais quem estava logado: não há mensagem a mostrar. Um timeout **não** entra (é
`TempestApiError` com `status: 0`).

### `describeApiError` — do erro para a frase na tela

```tsx
import {
  API_ERROR_MESSAGES,
  API_ERROR_OFFLINE_KEY,
  describeApiError,
} from 'tempest-react-native-sdk/http';

export const message = (error: unknown) =>
  describeApiError(error, 'Não foi possível salvar', {
    codes: { EMAIL_TAKEN: 'Esse e-mail já está em uso.' },
    statuses: { 403: 'Você não tem permissão para isso.' },
    offline: API_ERROR_MESSAGES.en[API_ERROR_OFFLINE_KEY],
  });
```

A ordem das regras:

1. Abort (`isAbortLikeError`) → `''`.
2. Não é `ApiError` (um `TypeError` de rede, por exemplo) → `fallback`.
3. `codes[error.code]`, depois `statuses[error.status]`.
4. `status: 0` → a frase `offline`.
5. Com `fields`: a frase `validation` (ou a mensagem do único campo, quando ela é o próprio
   `detail`).
6. Um `detail` do servidor (se `useDetail` não for `false`).
7. `` `${fallback} (HTTP ${status})` ``.

| Opção | Tipo | Descrição |
| --- | --- | --- |
| `codes` | `Record<string, string>` | Frase por `code` do backend. |
| `statuses` | `Record<number, string>` | Frase por status HTTP. |
| `offline` | `string` | Substitui a frase de "sem conexão". |
| `validation` | `string` | Substitui a frase de erro de validação. |
| `useDetail` | `boolean` | `false` ignora o `detail` do servidor. Padrão `true`. |

As frases embutidas ficam em `API_ERROR_MESSAGES` (`'pt-BR'` e `'en'`), indexadas pelas
chaves `API_ERROR_OFFLINE_KEY` (`'tempest.error.offline'`) e `API_ERROR_VALIDATION_KEY`
(`'tempest.error.validation'`) — as mesmas que um catálogo do [`/i18n`](i18n.md) pode
sobrescrever. `DEFAULT_API_ERROR_STRINGS` é o par pt-BR usado quando nada é passado.

!!! info "Diferença do web: sem `navigator.onLine`"
    O web consulta `navigator.onLine` para decidir se mostra "sem conexão" para um erro de
    rede sem status. O React Native não implementa isso, então aqui um erro que não é
    `ApiError` devolve o `fallback`. Para avisar que o aparelho está offline antes de a
    requisição falhar, use o `expo-network`.

!!! tip "Dentro de componente, `useDescribeApiError`"
    O hook `useDescribeApiError` do [`/hooks`](hooks.md) faz o mesmo lendo as frases do
    `I18nProvider` ativo.

## `parseResponse`

Valida um payload contra um schema e devolve o dado tipado. Aceita qualquer schema
compatível com Standard Schema ou com `safeParse` (zod, valibot…), sem o SDK depender
deles:

```tsx
import { z } from 'zod';

import { createApiClient, parseResponse } from 'tempest-react-native-sdk/http';

const api = createApiClient({ baseURL: 'https://api.exemplo.com' });

const OrderSchema = z.object({ id: z.number(), total: z.number() });

export async function getOrder(id: number) {
  const raw = await api.get<unknown>(`/orders/${id}`);
  return parseResponse(OrderSchema, raw, 'GET /orders/:id');
}
```

Se o contrato não bater, lança um `Error`: em desenvolvimento (`__DEV__`) com a lista de
problemas e o payload cru; em produção, uma frase curta em pt-BR.

## `generateIdempotencyKey`

Devolve um UUID v4 para o header `Idempotency-Key` de uma escrita que o servidor não pode
aplicar duas vezes (pagamento, pedido). Usa o `randomUUID` do `expo-crypto`; sem o módulo
nativo, cai para um id no formato v4 gerado com `Math.random()`.

## `uploadWithProgress`

Envia um arquivo com progresso por byte, via `XMLHttpRequest` (o XHR do React Native
reporta progresso de upload no Android, no iOS e no web). Rejeita com `TempestApiError` em
resposta não-2xx e resolve com o JSON da resposta (ou o texto cru, quando não é JSON).

```tsx
import { useState } from 'react';
import { Button, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import { uploadWithProgress, type UploadProgressEvent } from 'tempest-react-native-sdk/http';

const session = { token: null as string | null, epoch: 0 };

export function UploadPhoto() {
  const [progress, setProgress] = useState<number | null>(0);

  async function pickAndSend() {
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });
    if (picked.canceled) return;
    const asset = picked.assets[0];
    const form = new FormData();
    form.append('file', {
      uri: asset.uri,
      name: asset.fileName ?? 'foto.jpg',
      type: asset.mimeType ?? 'image/jpeg',
    } as unknown as Blob);
    await uploadWithProgress<{ id: string }>({
      url: 'https://api.exemplo.com/api/files',
      body: form,
      getToken: () => session.token,
      sessionKey: () => session.epoch,
      credentialOrigin: 'https://api.exemplo.com',
      onProgress: (event: UploadProgressEvent) => setProgress(event.fraction),
    });
  }

  return (
    <View>
      <Button title="Enviar foto" onPress={() => void pickAndSend()} />
      <Text>{progress === null ? 'Enviando...' : `${Math.round(progress * 100)}%`}</Text>
    </View>
  );
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `url` | `string` | — (obrigatório) | Destino. |
| `body` | `FormData \| Blob` | — (obrigatório) | O payload. |
| `method` | `'POST' \| 'PUT' \| 'PATCH'` | `'POST'` | Verbo. |
| `headers` | `Record<string, string>` | — | Headers extras. |
| `getToken` | `() => string \| null \| undefined` | — | Token enviado como `Bearer`, só para `credentialOrigin`/`trustedOrigins`. |
| `sessionKey` | `() => string \| number \| null \| undefined` | — | Se mudar entre o envio e a resposta, rejeita com `SessionSupersededError`. |
| `credentialOrigin` | `string` | a própria `url` | Origem a que o token pertence. |
| `trustedOrigins` | `readonly string[]` | — | Outras origens que podem receber o token. |
| `withCredentials` | `boolean` | `false` | Envia cookies. |
| `csrf` | `boolean \| CsrfOptions` | — | Header CSRF nas escritas (veja [`csrfHeaders`](#csrfheaders)). |
| `onProgress` | `(event: UploadProgressEvent) => void` | — | `loaded`, `total`, `fraction` (`0`–`1`, ou `null` sem total) e `lengthComputable`. |
| `signal` | `AbortSignal` | — | Cancela; rejeita com `AbortError`. |
| `parser` | `(raw: string) => unknown` | `JSON.parse` | Lê o corpo da resposta. |
| `requestId` | `() => string` | id aleatório | `X-Request-ID`; devolva `''` para não enviar. |
| `redirect` | `'follow' \| 'error'` | depende | `'error'` recusa redirecionamento com `code: 'REDIRECT_REFUSED'`. |

!!! warning "Defina `credentialOrigin` quando a `url` vem do servidor"
    No web, o padrão é a origem da página. No Android/iOS não há página, então o padrão é a
    própria `url` — o token vai para onde a `url` apontar. Se a `url` pode vir de uma
    resposta da API, fixe `credentialOrigin` na origem da sua API.

!!! info "Diferença do web: redirecionamento"
    Sem `onProgress` e com algum header fora de `Authorization`, `X-Request-ID`,
    `Content-Type` e `X-CSRF-Token`, o padrão é `redirect: 'error'`
    (o envio sai por `fetch`, e o progresso vira um único evento final). No Android/iOS o
    OkHttp/NSURLSession seguem o redirecionamento mesmo com `redirect: 'manual'`, então a
    recusa acontece quando a resposta chega, não antes de o corpo ir para o outro host.
    No caminho XHR, uma resposta vinda de outra origem também rejeita com
    `REDIRECT_REFUSED`.

## `uploadPresignedPost`

Envia um arquivo direto para o storage (S3, MinIO) por um formulário `POST` pré-assinado,
no formato que o `tempest-fastapi-sdk` entrega (`PresignedPost`: `url`, `fields`,
`max_bytes`). Os `fields` vão em ordem, o arquivo por último na parte `file`, sem token nem
header próprio.

```tsx
import { createApiClient, uploadPresignedPost, type PresignedPost } from 'tempest-react-native-sdk/http';

const api = createApiClient({ baseURL: 'https://api.exemplo.com' });

export async function sendToStorage(uri: string, size: number) {
  const post = await api.post<PresignedPost>('/uploads/presign', { body: { kind: 'avatar' } });
  await uploadPresignedPost(
    post,
    { uri, name: 'avatar.jpg', type: 'image/jpeg', size },
    { onProgress: (event) => console.log(event.fraction) }
  );
}
```

O `file` aceita um `Blob` ou um `NativeUploadFile` (`{ uri, name?, type?, size? }`), o
formato de um picker. Com `size`, um arquivo maior que `max_bytes` é recusado **antes** de
enviar (`413`, `code: 'FILE_TOO_LARGE'`); sem `size`, quem decide é a política assinada. Os
erros XML do S3 viram `TempestApiError` com os códigos do backend: `FILE_TOO_LARGE`,
`FILE_TOO_SMALL`, `SIGNED_URL_INVALID` e `SIGNED_URL_EXPIRED`.

Opções: `onProgress`, `signal` e `fileName` (nome da parte `file`).

## `createResumableUpload`

Upload retomável pelo protocolo tus 1.0: cria o upload (`POST`), consulta o offset
(`HEAD`), envia em pedaços (`PATCH`) e, no descarte, apaga (`DELETE`). O ponto de retomada
é salvo, então um app fechado no meio continua de onde parou.

```tsx
import { useState } from 'react';

import {
  createLocalUploadStorage,
  createResumableUpload,
  DEFAULT_CHUNK_SIZE,
  ResumableUploadSupersededError,
  type ResumableUpload,
} from 'tempest-react-native-sdk/http';

const session = { token: null as string | null };

export function useVideoUpload() {
  const [upload, setUpload] = useState<ResumableUpload | null>(null);
  const [fraction, setFraction] = useState(0);

  async function start(uri: string, userId: string) {
    const file = await (await fetch(uri)).blob();
    const handle = createResumableUpload({
      endpoint: 'https://api.exemplo.com/api/uploads/',
      file,
      chunkSize: DEFAULT_CHUNK_SIZE,
      metadata: { filename: 'video.mp4' },
      getToken: () => session.token,
      getPrincipal: () => userId,
      onProgress: (progress) => setFraction(progress.fraction),
    });
    setUpload(handle);
    try {
      const result = await handle.start();
      if (result) console.log('pronto em', result.url);
    } catch (error) {
      if (error instanceof ResumableUploadSupersededError) return;
      throw error;
    }
  }

  return { start, pause: () => upload?.pause(), resume: () => upload?.resume(), fraction };
}

const uploads = createLocalUploadStorage();

export async function signOut() {
  await uploads.clear();
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `endpoint` | `string` | — (obrigatório) | URL de criação do tus. |
| `file` | `Blob` | — (obrigatório) | O arquivo. No Android/iOS, leia com `await (await fetch(uri)).blob()`. |
| `chunkSize` | `number` | `DEFAULT_CHUNK_SIZE` (5 MiB) | Tamanho de cada `PATCH`. |
| `metadata` | `Record<string, string>` | — | `Upload-Metadata` do tus. |
| `headers` | `Record<string, string>` | — | Headers extras; requisições com eles nunca seguem redirecionamento. |
| `getToken` | `() => string \| null \| undefined` | — | Token, só para `endpoint` + `trustedOrigins`. |
| `getPrincipal` | `() => string \| number \| null \| undefined` | — | Quem está logado. Liga o registro à conta; se mudar no meio, para com `ResumableUploadSupersededError('principal')`. |
| `trustedOrigins` | `readonly string[]` | — | Outras origens que podem receber o token. |
| `withCredentials` | `boolean` | `false` | Envia cookies. |
| `csrf` | `boolean \| CsrfOptions` | — | Header CSRF nas escritas. |
| `key` | `string` | `uploadFingerprint(endpoint, file)` | Chave do registro de retomada. |
| `storage` | `ResumableUploadStorage \| null` | `createLocalUploadStorage()` | Onde o registro fica; `null` desliga a persistência. |
| `retry` | `RetryOptions` | 5 tentativas | Backoff de um pedaço que falhou. |
| `onProgress` | `(progress: ResumableUploadProgress) => void` | — | `loaded`, `total`, `fraction` e `resumedFrom`. |
| `onStateChange` | `(state: ResumableUploadState) => void` | — | `'idle'`, `'creating'`, `'uploading'`, `'paused'`, `'done'`, `'error'` ou `'aborted'`. |

O handle (`ResumableUpload`) tem `start()`, `pause()`, `resume()`, `abort({ discard? })` e os
campos `state`, `offset`, `url` e `key`. `start()` e `resume()` resolvem com
`{ url, size }` (`ResumableUploadResult`), ou `null` quando o upload foi pausado ou abortado.
`abort({ discard: true })` também envia o `DELETE` do tus e esquece o registro.

!!! warning "Passe `getPrincipal`"
    Só com `getToken`, o registro fica ligado a uma impressão do token: uma troca de conta
    no meio não é detectada, a menos que `abort()` ou `clear()` rodem no logout. Em
    desenvolvimento, o SDK avisa no console.

!!! tip "Limpe os registros no logout"
    `createLocalUploadStorage(prefix?, backend?)` cria o armazenamento padrão (prefixo
    `'tempest-upload:'`, AsyncStorage). O `clear()` dele apaga todos os registros do
    prefixo e encerra os uploads que os usam: um em andamento para com
    `ResumableUploadSupersededError('cleared')`. Chame no logout para a próxima conta não
    herdar as URLs de upload da anterior. O `backend` aceita qualquer
    `UploadKeyValueStore` (`getItem`, `setItem`, `removeItem`, `getAllKeys`) — útil em teste
    ou com um store criptografado.

`uploadFingerprint(endpoint, file)` é a chave padrão: endpoint + nome + tamanho + tipo +
data de modificação do arquivo.

!!! info "`ResumableUploadSupersededError`"
    Tem `reason: 'principal' | 'cleared'`. É um abort, não uma falha:
    `isAbortLikeError` o reconhece e o `describeApiError` devolve `''`.

## Utilitários de URL e credencial

### `buildApiUrl`

Junta `baseURL`, `prefix` e `path` e acrescenta `params` — a mesma função que o cliente usa:

```tsx
import { buildApiUrl } from 'tempest-react-native-sdk/http';

export const fullUrl = buildApiUrl('https://api.exemplo.com', '/users', {
  prefix: '/api',
  params: { page: 2, q: undefined },
});
```

O resultado é `https://api.exemplo.com/api/users?page=2`: `null`/`undefined` são omitidos,
uma chave que já existe na query é substituída, o `prefix` não é duplicado e um `path`
absoluto é usado como está.

!!! info "Diferença do web: sem `URL`"
    A implementação não usa `URL`, cujo polyfill do React Native não tem um
    `searchParams` que funcione. Uma `baseURL` relativa só resolve no web; no Android/iOS
    lança `TypeError`.

### `isTrustedCredentialTarget`

`isTrustedCredentialTarget(target, reference, trustedOrigins?)` diz se uma requisição para
`target` pode levar a credencial que pertence a `reference` (a origem da API). É a regra
que o upload e o CSRF usam. No Android/iOS, um `target` relativo é permitido (não há
origem a atravessar).

```tsx
import { isTrustedCredentialTarget } from 'tempest-react-native-sdk/http';

export const trusted = isTrustedCredentialTarget('https://cdn.exemplo.com/x', 'https://api.exemplo.com', [
  'https://cdn.exemplo.com',
]);
```

### `csrfHeaders`

Devolve o header CSRF que uma escrita deve levar, ou `{}`. Só para métodos inseguros, nunca
substitui um header já definido e só para `reference`/`trustedOrigins`. As constantes
`DEFAULT_CSRF_HEADER_NAME` (`'X-CSRF-Token'`) e `DEFAULT_CSRF_COOKIE_NAME` (`'csrf_token'`)
são os padrões.

```tsx
import { csrfHeaders } from 'tempest-react-native-sdk/http';

export const csrf = csrfHeaders({
  method: 'POST',
  url: 'https://api.exemplo.com/api/orders',
  reference: 'https://api.exemplo.com',
  csrf: { getToken: () => 'token-do-login' },
});
```

!!! info "Diferença do web: passe `getToken`"
    O `CsrfOptions.cookieName` só funciona no web (lê `document.cookie`). No Android/iOS,
    passe `csrf: { getToken }` com o token que veio, por exemplo, no corpo do login. Sem
    token, a escrita sai sem o header e, em desenvolvimento, o SDK avisa uma vez.

## Recapitulando

- `createApiClient` cria o cliente: `baseURL` absoluta, `getToken`, `refresh` com uma
  repetição, `onUnauthorized` para deslogar, `getSessionEpoch` contra respostas de sessões
  que acabaram.
- `retry` vem desligado e só repete métodos idempotentes com status `0`/`408`/`425`/`429`/`5xx`;
  um `Retry-After` na resposta (`error.retryAfter`) substitui o backoff daquela espera.
- Falhas são `TempestApiError` (`status`, `detail`, `code`, `requestId`, `retryAfter`, `fields`);
  `describeApiError` vira frase, `isAbortLikeError` filtra o que não é erro.
- Uploads: `api.upload` para o simples, `uploadWithProgress` para barra de progresso,
  `uploadPresignedPost` para o storage, `createResumableUpload` para arquivos grandes.
- No nativo, `trustedOrigins` e `csrf` do cliente são ignorados, e não existe
  `navigator.onLine` nem `DOMException`.

Próximo: guardar essas respostas em cache com o [`/query`](query.md).
