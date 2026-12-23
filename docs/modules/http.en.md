# HTTP

`tempest-react-native-sdk/http` is the app's network layer: a typed `fetch` client with a
token, session refresh, retries, timeouts and errors shaped like `tempest-fastapi-sdk`'s,
plus uploads (with progress, straight to storage, and resumable).

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
```

The API is the same as the `tempest-react-sdk` web package — names, options and errors
match — so data code is usually shareable across both platforms. The differences are where
React Native lacks what the browser has (page cookies, `navigator.onLine`,
`DOMException`), and each one is flagged on this page.

## Installation

`/http` needs `expo-crypto` (it generates `X-Request-ID` and `Idempotency-Key`; Hermes has
no `crypto.randomUUID`):

```bash
npx expo install expo-crypto
```

The resumable upload keeps its resume point in AsyncStorage. If you use
`createResumableUpload`, install it too:

```bash
npx expo install @react-native-async-storage/async-storage
```

!!! warning "Without AsyncStorage, resuming does not survive the app closing"
    When AsyncStorage's native module is not installed, the default storage silently falls
    back to an in-memory `Map`. Uploads still work, but an app closed mid-upload starts
    over.

!!! tip "First time here?"
    The [Data with /http and /query](../tutorial/data.md) tutorial builds a full screen with
    this client and `/query`. This page is the reference for each piece.

## When to use

- Every call to your API goes through a `createApiClient`.
- To validate a response against a schema (zod, valibot…), pair it with `parseResponse`.
- For uploads with a progress bar, `uploadWithProgress`; straight to S3/MinIO through a
  pre-signed URL, `uploadPresignedPost`; a large file that must survive a dropped
  connection, `createResumableUpload`.
- To show an error to a person, `describeApiError`.

## `createApiClient`

Create the client once, in its own module, and export the instance:

```tsx title="src/services/api.ts"
import { createApiClient } from 'tempest-react-native-sdk/http';

const session = { token: null as string | null, epoch: 0 };

export const api = createApiClient({
  baseURL: 'https://api.example.com',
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

!!! info "Use `createTempestAuth` instead of wiring it by hand"
    `getToken`, `getSessionEpoch`, `refresh` and `onUnauthorized` are exactly what
    `/auth`'s `createTempestAuth` sets up. The example above shows the contract; in a real
    app, prefer the client it returns. See [Authentication](auth.md).

### Options (`ApiClientConfig`)

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `baseURL` | `string` | — (required) | Absolute API URL. May carry a path (`https://api.x.com/v1`). On Android/iOS, a relative URL throws `TypeError`. |
| `prefix` | `string` | — | Segment nested under every request (`'/api'`). Not doubled when `path` already starts with it. |
| `getToken` | `() => string \| null \| undefined` | — | Read on every request; a string sends `Authorization: Bearer <token>`. |
| `getSessionEpoch` | `() => number` | — | Counter that changes on every session switch. A response that lands after the session changed rejects with `SessionSupersededError`. |
| `refresh` | `(context) => Promise<void>` | — | On a 401 the client awaits `refresh` (a single shared in-flight call) and replays the request **once**. |
| `onUnauthorized` | `(response, context) => void \| Promise<void>` | — | Called when the request ends unauthorized (401 without `refresh`, a failed `refresh`, or a replay that got 401 again). Use it to sign out. |
| `retry` | `boolean \| RetryOptions` | off | Retries with exponential backoff. See [Retries](#retries). |
| `timeout` | `number \| null` | `15000` | Per-attempt limit in ms; `null` disables it. |
| `uploadTimeout` | `number \| null` | `300000` | Limit when `body` is a `FormData`. |
| `requestId` | `() => string` | random id | Generates each request's `X-Request-ID`. |
| `logger` | `ApiClientLogger` | — | Gets a `debug` per success and a `warn` per failure, with `requestId` and duration. |
| `withCredentials` | `boolean` | `false` | Sends cookies (`credentials: 'include'`). |
| `headers` | `Record<string, string>` | — | Default headers, merged into every request to the `baseURL` origin. |
| `fetcher` | `typeof fetch` | global `fetch` | Alternative implementation (tests). |
| `trustedOrigins` | `readonly string[]` | — | Accepted for parity; **ignored on native** (see below). |
| `csrf` | `boolean \| Record<string, unknown>` | — | Accepted for parity; **ignored on native** (see below). |

!!! info "Web difference: `trustedOrigins` and `csrf`"
    On native, the token and default `headers` only go to the `baseURL` origin; there is
    no way to allow a second origin in `createApiClient`. And Android/iOS have no
    `document.cookie`: instead of reading the `csrf_token` cookie, the client captures the
    `X-CSRF-Token` header the server sends on a response and echoes it on later writes,
    on its own. Both options are accepted (the same code compiles on both platforms) and
    ignored.

### Methods (`ApiClient`)

| Method | What it does |
| --- | --- |
| `get<T>(path, options?)` | `GET`. |
| `post<T>(path, options?)`, `put`, `patch`, `delete` | The matching verb; the body goes in `options.body`. |
| `request<T>(path, options?)` | Any method, through `options.method`. |
| `blob(path, options?)` | Downloads the response as a `Blob`. |
| `arrayBuffer(path, options?)` | Downloads the response as an `ArrayBuffer`. |
| `upload<T>(path, formData, method?, options?)` | Sends a `FormData` (`'POST'` by default, or `'PUT'`/`'PATCH'`), with `uploadTimeout`. |
| `url(path, params?)` | The absolute URL a request to `path` would hit, without sending anything or attaching the token. |
| `wsUrl(path, params?)` | The same, with `http` → `ws` and `https` → `wss`. |

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';

const api = createApiClient({ baseURL: 'https://api.example.com', prefix: '/api' });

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

Per-request options (`RequestOptions`, exported by `/http` along with `RetryOptions`, so
a helper of yours is typed without copying the shape):

```tsx
import { createApiClient, type RequestOptions } from 'tempest-react-native-sdk/http';

const api = createApiClient({ baseURL: 'https://api.example.com' });

export function getWithTenant<T>(path: string, tenant: string, options: RequestOptions = {}): Promise<T> {
  return api.get<T>(path, { ...options, headers: { ...options.headers, 'X-Tenant': tenant } });
}
```

| Option | Type | Description |
| --- | --- | --- |
| `body` | `unknown` | Serialized as JSON (with `Content-Type: application/json`), except `FormData`. |
| `params` | `Record<string, string \| number \| boolean \| null \| undefined>` | Query string. `null`/`undefined` are skipped. |
| `headers` | `Record<string, string>` | Headers for this request. |
| `signal` | `AbortSignal \| null` | Cancels the request. |
| `timeout` | `number \| null` | Overrides the client's `timeout`. |
| `retry` | `boolean \| RetryOptions` | Overrides the client's `retry`. |
| `skipAuth` | `boolean` | Does not send the token. |
| `skipAuthRetry` | `boolean` | Does not try `refresh` on a 401. |
| `credentials` | `RequestCredentials` | Overrides `withCredentials`. |

!!! info "Web difference: `RequestInit` fields"
    Of the `RequestInit` fields only `method`, `headers`, `signal` and `credentials` reach
    the native transport. `cache`, `mode`, `redirect` and `integrity` are browser `fetch`
    concepts and are ignored.

How the response is read:

- `204` resolves with `undefined`.
- `Content-Type: application/json` → object (an empty JSON body becomes `{}`).
- `text/*` → `string`.
- Any other `Content-Type` → `Blob`. No `Content-Type` → `string`.
- The public auth routes (`/auth/login`, `/auth/refresh`, `/auth/recuperar-senha`,
  `/auth/redefinir-senha`) never carry the token: a 401 there means wrong credentials.

### Uploading a file picked on the device

On Android/iOS a file goes into `FormData` as `{ uri, name, type }` — the shape
`expo-image-picker` and `expo-document-picker` return:

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';

const api = createApiClient({ baseURL: 'https://api.example.com' });

type User = { id: number; name: string };

export async function uploadAvatar(uri: string): Promise<User> {
  const form = new FormData();
  form.append('file', { uri, name: 'avatar.jpg', type: 'image/jpeg' } as unknown as Blob);
  return api.upload<User>('/users/me/avatar', form, 'PUT');
}
```

!!! tip "Why `as unknown as Blob`?"
    `FormData.append`'s type comes from the DOM and only accepts `string | Blob`. React
    Native accepts the `{ uri, name, type }` object at runtime, but TypeScript does not
    know that. The cast is the standard way to tell it.

### Session refresh

With `refresh`, a 401 triggers **one** renewal (concurrent calls await the same one) and the
request is replayed once. The `context` (`RequestAuthContext`) carries the `token` and
`epoch` the rejected request was sent with:

```tsx
import { createApiClient, type ApiClient, type ApiClientConfig } from 'tempest-react-native-sdk/http';
import { SessionSupersededError } from 'tempest-react-native-sdk/auth';

const session = { token: null as string | null, epoch: 0 };

const refreshingConfig: ApiClientConfig = {
  baseURL: 'https://api.example.com',
  getToken: () => session.token,
  getSessionEpoch: () => session.epoch,
  refresh: async ({ epoch }) => {
    const tokens = await createApiClient({ baseURL: 'https://api.example.com' }).post<{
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

!!! warning "`refresh` replays only once"
    If the replay gets a 401 again, the client gives up, calls `onUnauthorized` and
    rejects. A `refresh` that resolves does not prove the session is valid (revoked token,
    withdrawn permission); without this cutoff the app would loop on 401s.

!!! warning "`onUnauthorized` should not make requests"
    Its job is local: clear the store, storage and cache. A `POST /auth/logout` in there
    goes out with the token the server just refused. If the hook throws, the error is
    swallowed (and sent to `logger` as a `warn`): the caller still gets the original 401.
    The exception is `SessionSupersededError`, which is passed through.

!!! info "`SessionSupersededError`: the session changed midway"
    When `getSessionEpoch` changes between a token-carrying request leaving and its
    response landing — sign-out, or sign-out followed by another account signing in — the
    request rejects with `SessionSupersededError` instead of delivering data (or a 401)
    from the session that ended. In that case **neither** `refresh` **nor**
    `onUnauthorized` is called: ending the current session over the previous one's 401
    would be a bug. The class is exported by `/auth`; handle it with `isAbortLikeError`
    (below).

### Retries

`retry` is off by default. Turned on (`true` or `RetryOptions`), the client replays with
exponential backoff only what can succeed the second time: idempotent methods (`GET`,
`HEAD`, `OPTIONS`) that failed with status `0`, `408`, `425`, `429` or `5xx`. A
`SessionSupersededError` is never replayed.

```tsx
import {
  createApiClient,
  generateIdempotencyKey,
  isApiError,
  isRetriableStatus,
  retry,
} from 'tempest-react-native-sdk/http';

const resilientApi = createApiClient({
  baseURL: 'https://api.example.com',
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
    onRetry: ({ attempt, delay }) => console.log(`attempt ${attempt} in ${delay}ms`),
  });
}
```

`RetryOptions` (the same object for the client's `retry` and the `retry` function):

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `retries` | `number` | `3` | Total attempts, **including the first**. `0`, negatives or fractions below 1 mean a single attempt. |
| `initialDelay` | `number` | `300` | First wait in ms; doubles every attempt. |
| `maxDelay` | `number` | `10000` | Wait cap. |
| `respectRetryAfter` | `boolean` | `true` | Uses `error.retryAfter` (seconds, read from the `Retry-After` header by `createApiClient`) instead of the backoff, capped at `maxDelay`. |
| `shouldRetry` | `(error, attempt) => boolean` | see below | Decides whether to replay. |
| `onRetry` | `({ attempt, delay, error }) => void` | — | Called before each wait. |
| `signal` | `AbortSignal` | — | Stops the waits with an `AbortError`. |

The `retry` function's default `shouldRetry` replays any error without the `ApiError` shape
(a transport failure) and, for those with it, only the statuses `isRetriableStatus` accepts.

!!! warning "Replaying a `POST` needs an `Idempotency-Key`"
    The client refuses to replay a non-idempotent method with the default `shouldRetry`.
    To replay a write, pass your own `shouldRetry` **and** an `Idempotency-Key`
    (`generateIdempotencyKey()`) so the server never applies the operation twice.

!!! note "`isRetriableStatus(status)`"
    `true` for `0` (never landed), `408`, `425`, `429` and any `>= 500`. It is the single
    rule used by the client, by `retry` and by `/query`'s `shouldRetryQuery`.

### Timeouts and cancellation

Each attempt gets the `timeout` limit (`15000` ms; `300000` ms for `FormData`). When it
fires, the request rejects with a `TempestApiError` of `status: 0`, which
`describeApiError` shows as "offline". An aborted `signal` rejects with an error whose
`name` is `'AbortError'`:

```tsx
import { createApiClient, isAbortLikeError } from 'tempest-react-native-sdk/http';

const api = createApiClient({ baseURL: 'https://api.example.com' });

export async function cancellable() {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), 2_000);
  try {
    return await api.get('/search', { params: { q: 'sneakers' }, signal: controller.signal, timeout: null });
  } catch (error) {
    if (isAbortLikeError(error)) return null;
    throw error;
  }
}
```

!!! info "Web difference: no `DOMException`"
    Hermes does not define `DOMException`, so the abort is a plain `Error` with
    `name: 'AbortError'`. Test the name (`isAbortLikeError`), never
    `instanceof DOMException`.

### Request logging

`logger` gets a `debug` per successful request and a `warn` per failure, with `requestId`
and `ms`. [`/logger`](logger.md)'s `createLogger` fits directly:

```tsx
import { createApiClient, type ApiClientLogger } from 'tempest-react-native-sdk/http';
import { createLogger } from 'tempest-react-native-sdk/logger';

const apiLogger: ApiClientLogger = createLogger({ level: 'debug' });

export const loggedApi = createApiClient({ baseURL: 'https://api.example.com', logger: apiLogger });
```

## Errors

### `TempestApiError`

Every non-2xx response from `createApiClient`, `uploadWithProgress` and
`createResumableUpload` rejects with a `TempestApiError` — a real `Error`, with a stack —
shaped like the `tempest-fastapi-sdk` envelope:

| Field | Type | Description |
| --- | --- | --- |
| `status` | `number` | HTTP status; `0` when the request timed out. |
| `detail` | `string` | Server message (`detail`/`message`). A FastAPI `422` becomes `"field: msg; field: msg"`. Without a useful body, `"Erro <status>"`. |
| `code` | `string \| undefined` | Backend's programmatic code (`EMAIL_TAKEN`). |
| `requestId` | `string \| undefined` | `details.request_id`, or the `X-Request-ID` header, or the id the client sent. |
| `retryAfter` | `number \| undefined` | The `Retry-After` header in seconds (integer or HTTP date); `undefined` without the header or with an unreadable value. |
| `fields` | `Record<string, string> \| undefined` | Per-field message, taken from the `422` or from `field`/`details.field`. |
| `body` | `unknown` | The original body. |

```tsx
import { useState } from 'react';
import { Button, Text, View } from 'react-native';

import {
  createApiClient,
  describeApiError,
  isAbortLikeError,
  TempestApiError,
} from 'tempest-react-native-sdk/http';

const api = createApiClient({ baseURL: 'https://api.example.com' });

export function SaveButton() {
  const [message, setMessage] = useState('');

  async function save() {
    try {
      await api.post('/orders', { body: { sku: 'ABC', qty: 1 } });
      setMessage('Order saved!');
    } catch (error) {
      if (isAbortLikeError(error)) return;
      if (error instanceof TempestApiError && error.code === 'OUT_OF_STOCK') {
        setMessage('Out of stock.');
        return;
      }
      setMessage(describeApiError(error, 'Could not save the order'));
    }
  }

  return (
    <View>
      <Button title="Save" onPress={() => void save()} />
      <Text>{message}</Text>
    </View>
  );
}
```

!!! tip "`retryAfter` drives the retry wait"
    When a `429` or `503` arrives with `Retry-After: 30`, the error carries `retryAfter: 30`
    and the client's `retry` (with `respectRetryAfter`, the default) waits those 30 s,
    capped at `maxDelay`, instead of the exponential backoff. Without the header, the
    backoff applies.

### `isApiError` and validation `fields`

`isApiError(error)` is a type guard for the `ApiError` shape (`status` + `detail`): it
accepts a `TempestApiError` and also a plain object with those fields. To route a `422`'s
errors into a form, read `fields`:

```tsx
import { isApiError } from 'tempest-react-native-sdk/http';

export function fieldErrors(error: unknown): Record<string, string> {
  if (isApiError(error) && error.status === 422) return error.fields ?? {};
  return {};
}
```

### `isAbortLikeError` — an abort is not an error

`true` when the error's `name` is `AbortError`, `SessionSupersededError` or
`ResumableUploadSupersededError`. In all three either the person asked to stop, or they are
no longer the one who was signed in: there is no message to show. A timeout does **not**
qualify (it is a `TempestApiError` with `status: 0`).

### `describeApiError` — from error to on-screen sentence

```tsx
import {
  API_ERROR_MESSAGES,
  API_ERROR_OFFLINE_KEY,
  describeApiError,
} from 'tempest-react-native-sdk/http';

export const message = (error: unknown) =>
  describeApiError(error, 'Could not save', {
    codes: { EMAIL_TAKEN: 'That e-mail is already in use.' },
    statuses: { 403: 'You are not allowed to do that.' },
    offline: API_ERROR_MESSAGES.en[API_ERROR_OFFLINE_KEY],
  });
```

Rule order:

1. Abort (`isAbortLikeError`) → `''`.
2. Not an `ApiError` (a network `TypeError`, for instance) → `fallback`.
3. `codes[error.code]`, then `statuses[error.status]`.
4. `status: 0` → the `offline` sentence.
5. With `fields`: the `validation` sentence (or the single field's message, when it is the
   `detail` itself).
6. A server `detail` (unless `useDetail` is `false`).
7. `` `${fallback} (HTTP ${status})` ``.

| Option | Type | Description |
| --- | --- | --- |
| `codes` | `Record<string, string>` | Sentence per backend `code`. |
| `statuses` | `Record<number, string>` | Sentence per HTTP status. |
| `offline` | `string` | Replaces the "offline" sentence. |
| `validation` | `string` | Replaces the validation-error sentence. |
| `useDetail` | `boolean` | `false` ignores the server `detail`. Default `true`. |

The built-in sentences live in `API_ERROR_MESSAGES` (`'pt-BR'` and `'en'`), keyed by
`API_ERROR_OFFLINE_KEY` (`'tempest.error.offline'`) and `API_ERROR_VALIDATION_KEY`
(`'tempest.error.validation'`) — the same keys an [`/i18n`](i18n.md) catalog can override.
`DEFAULT_API_ERROR_STRINGS` is the pt-BR pair used when nothing is passed.

!!! info "Web difference: no `navigator.onLine`"
    The web checks `navigator.onLine` to decide whether a status-less network error reads
    as "offline". React Native does not implement it, so here a non-`ApiError` returns
    `fallback`. To warn that the device is offline before a request fails, use
    `expo-network`.

!!! tip "Inside a component, `useDescribeApiError`"
    The `useDescribeApiError` hook from [`/hooks`](hooks.md) does the same, reading the
    sentences from the active `I18nProvider`.

## `parseResponse`

Validates a payload against a schema and returns the typed data. Accepts any Standard
Schema or `safeParse`-compatible schema (zod, valibot…), without the SDK depending on them:

```tsx
import { z } from 'zod';

import { createApiClient, parseResponse } from 'tempest-react-native-sdk/http';

const api = createApiClient({ baseURL: 'https://api.example.com' });

const OrderSchema = z.object({ id: z.number(), total: z.number() });

export async function getOrder(id: number) {
  const raw = await api.get<unknown>(`/orders/${id}`);
  return parseResponse(OrderSchema, raw, 'GET /orders/:id');
}
```

On a contract mismatch it throws an `Error`: in development (`__DEV__`) listing every issue
and the raw payload; in production, a short pt-BR sentence.

## `generateIdempotencyKey`

Returns a v4 UUID for the `Idempotency-Key` header of a write the server must not apply
twice (payment, order). Uses `expo-crypto`'s `randomUUID`; without the native module it
falls back to a v4-shaped id built from `Math.random()`.

## `uploadWithProgress`

Uploads a file with byte-level progress over `XMLHttpRequest` (React Native's XHR reports
upload progress on Android, iOS and web). Rejects with `TempestApiError` on a non-2xx
response and resolves with the response JSON (or the raw text when it is not JSON).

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
      name: asset.fileName ?? 'photo.jpg',
      type: asset.mimeType ?? 'image/jpeg',
    } as unknown as Blob);
    await uploadWithProgress<{ id: string }>({
      url: 'https://api.example.com/api/files',
      body: form,
      getToken: () => session.token,
      sessionKey: () => session.epoch,
      credentialOrigin: 'https://api.example.com',
      onProgress: (event: UploadProgressEvent) => setProgress(event.fraction),
    });
  }

  return (
    <View>
      <Button title="Upload photo" onPress={() => void pickAndSend()} />
      <Text>{progress === null ? 'Uploading...' : `${Math.round(progress * 100)}%`}</Text>
    </View>
  );
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `url` | `string` | — (required) | Target. |
| `body` | `FormData \| Blob` | — (required) | The payload. |
| `method` | `'POST' \| 'PUT' \| 'PATCH'` | `'POST'` | Verb. |
| `headers` | `Record<string, string>` | — | Extra headers. |
| `getToken` | `() => string \| null \| undefined` | — | Token sent as `Bearer`, only to `credentialOrigin`/`trustedOrigins`. |
| `sessionKey` | `() => string \| number \| null \| undefined` | — | If it changes between sending and the answer, rejects with `SessionSupersededError`. |
| `credentialOrigin` | `string` | `url` itself | Origin the token belongs to. |
| `trustedOrigins` | `readonly string[]` | — | Other origins allowed to receive the token. |
| `withCredentials` | `boolean` | `false` | Sends cookies. |
| `csrf` | `boolean \| CsrfOptions` | — | CSRF header on writes (see [`csrfHeaders`](#csrfheaders)). |
| `onProgress` | `(event: UploadProgressEvent) => void` | — | `loaded`, `total`, `fraction` (`0`–`1`, or `null` without a total) and `lengthComputable`. |
| `signal` | `AbortSignal` | — | Cancels; rejects with `AbortError`. |
| `parser` | `(raw: string) => unknown` | `JSON.parse` | Reads the response body. |
| `requestId` | `() => string` | random id | `X-Request-ID`; return `''` to skip it. |
| `redirect` | `'follow' \| 'error'` | depends | `'error'` refuses a redirect with `code: 'REDIRECT_REFUSED'`. |

!!! warning "Set `credentialOrigin` when `url` comes from the server"
    On the web the default is the page origin. Android/iOS have no page, so the default is
    `url` itself — the token goes wherever `url` points. If `url` may come from an API
    response, pin `credentialOrigin` to your API origin.

!!! info "Web difference: redirects"
    Without `onProgress` and with a header other than `Authorization`, `X-Request-ID`,
    `Content-Type` and `X-CSRF-Token`, the default is `redirect: 'error'` (the upload goes
    out through `fetch`, and progress is a single final event). On Android/iOS,
    OkHttp/NSURLSession follow redirects even with `redirect: 'manual'`, so the refusal
    happens when the answer arrives, not before the body reaches the other host. On the
    XHR path, an answer from another origin also rejects with `REDIRECT_REFUSED`.

## `uploadPresignedPost`

Uploads a file straight to storage (S3, MinIO) through a pre-signed `POST` form, in the
shape `tempest-fastapi-sdk` hands out (`PresignedPost`: `url`, `fields`, `max_bytes`). The
`fields` go in order, the file last in the `file` part, with no token or custom header.

```tsx
import { createApiClient, uploadPresignedPost, type PresignedPost } from 'tempest-react-native-sdk/http';

const api = createApiClient({ baseURL: 'https://api.example.com' });

export async function sendToStorage(uri: string, size: number) {
  const post = await api.post<PresignedPost>('/uploads/presign', { body: { kind: 'avatar' } });
  await uploadPresignedPost(
    post,
    { uri, name: 'avatar.jpg', type: 'image/jpeg', size },
    { onProgress: (event) => console.log(event.fraction) }
  );
}
```

`file` takes a `Blob` or a `NativeUploadFile` (`{ uri, name?, type?, size? }`), a picker's
shape. With `size`, a file over `max_bytes` is refused **before** sending (`413`,
`code: 'FILE_TOO_LARGE'`); without it, the signed policy decides. S3 XML errors become a
`TempestApiError` with the backend codes: `FILE_TOO_LARGE`, `FILE_TOO_SMALL`,
`SIGNED_URL_INVALID` and `SIGNED_URL_EXPIRED`.

Options: `onProgress`, `signal` and `fileName` (name of the `file` part).

## `createResumableUpload`

Resumable upload over the tus 1.0 protocol: creates the upload (`POST`), reads the offset
(`HEAD`), sends chunks (`PATCH`) and, on discard, deletes it (`DELETE`). The resume point is
persisted, so an app closed midway continues where it stopped.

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
      endpoint: 'https://api.example.com/api/uploads/',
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
      if (result) console.log('done at', result.url);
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

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `endpoint` | `string` | — (required) | tus creation URL. |
| `file` | `Blob` | — (required) | The file. On Android/iOS, read it with `await (await fetch(uri)).blob()`. |
| `chunkSize` | `number` | `DEFAULT_CHUNK_SIZE` (5 MiB) | Size of each `PATCH`. |
| `metadata` | `Record<string, string>` | — | tus `Upload-Metadata`. |
| `headers` | `Record<string, string>` | — | Extra headers; requests carrying them never follow redirects. |
| `getToken` | `() => string \| null \| undefined` | — | Token, only to `endpoint` + `trustedOrigins`. |
| `getPrincipal` | `() => string \| number \| null \| undefined` | — | Who is signed in. Binds the record to the account; if it changes midway, stops with `ResumableUploadSupersededError('principal')`. |
| `trustedOrigins` | `readonly string[]` | — | Other origins allowed to receive the token. |
| `withCredentials` | `boolean` | `false` | Sends cookies. |
| `csrf` | `boolean \| CsrfOptions` | — | CSRF header on writes. |
| `key` | `string` | `uploadFingerprint(endpoint, file)` | Resume record key. |
| `storage` | `ResumableUploadStorage \| null` | `createLocalUploadStorage()` | Where the record lives; `null` disables persistence. |
| `retry` | `RetryOptions` | 5 attempts | Backoff for a failed chunk. |
| `onProgress` | `(progress: ResumableUploadProgress) => void` | — | `loaded`, `total`, `fraction` and `resumedFrom`. |
| `onStateChange` | `(state: ResumableUploadState) => void` | — | `'idle'`, `'creating'`, `'uploading'`, `'paused'`, `'done'`, `'error'` or `'aborted'`. |

The handle (`ResumableUpload`) has `start()`, `pause()`, `resume()`, `abort({ discard? })` and
the `state`, `offset`, `url` and `key` fields. `start()` and `resume()` resolve with
`{ url, size }` (`ResumableUploadResult`), or `null` when the upload was paused or aborted.
`abort({ discard: true })` also sends the tus `DELETE` and forgets the record.

!!! warning "Pass `getPrincipal`"
    With `getToken` only, the record is bound to a token fingerprint: an account switch
    midway is not detected unless `abort()` or `clear()` runs at sign-out. In development
    the SDK warns in the console.

!!! tip "Clear the records at sign-out"
    `createLocalUploadStorage(prefix?, backend?)` builds the default storage (prefix
    `'tempest-upload:'`, AsyncStorage). Its `clear()` deletes every record under the prefix
    and ends the uploads using them: one in flight stops with
    `ResumableUploadSupersededError('cleared')`. Call it at sign-out so the next account
    does not inherit the previous one's upload URLs. `backend` takes any
    `UploadKeyValueStore` (`getItem`, `setItem`, `removeItem`, `getAllKeys`) — handy in
    tests or with an encrypted store.

`uploadFingerprint(endpoint, file)` is the default key: endpoint + name + size + type +
modification time of the file.

!!! info "`ResumableUploadSupersededError`"
    Carries `reason: 'principal' | 'cleared'`. It is an abort, not a failure:
    `isAbortLikeError` recognizes it and `describeApiError` returns `''`.

## URL and credential utilities

### `buildApiUrl`

Joins `baseURL`, `prefix` and `path` and appends `params` — the same function the client
uses:

```tsx
import { buildApiUrl } from 'tempest-react-native-sdk/http';

export const fullUrl = buildApiUrl('https://api.example.com', '/users', {
  prefix: '/api',
  params: { page: 2, q: undefined },
});
```

The result is `https://api.example.com/api/users?page=2`: `null`/`undefined` are skipped, a
key already in the query is replaced, the `prefix` is not doubled and an absolute `path` is
used as is.

!!! info "Web difference: no `URL`"
    The implementation does not use `URL`, whose React Native polyfill lacks a working
    `searchParams`. A relative `baseURL` only resolves on web; on Android/iOS it throws
    `TypeError`.

### `isTrustedCredentialTarget`

`isTrustedCredentialTarget(target, reference, trustedOrigins?)` says whether a request to
`target` may carry the credential that belongs to `reference` (the API origin). It is the
rule the uploads and CSRF use. On Android/iOS a relative `target` is allowed (there is no
origin to cross).

```tsx
import { isTrustedCredentialTarget } from 'tempest-react-native-sdk/http';

export const trusted = isTrustedCredentialTarget('https://cdn.example.com/x', 'https://api.example.com', [
  'https://cdn.example.com',
]);
```

### `csrfHeaders`

Returns the CSRF header a write should carry, or `{}`. Unsafe methods only, never replaces
a header already set, and only to `reference`/`trustedOrigins`. The constants
`DEFAULT_CSRF_HEADER_NAME` (`'X-CSRF-Token'`) and `DEFAULT_CSRF_COOKIE_NAME`
(`'csrf_token'`) are the defaults.

```tsx
import { csrfHeaders } from 'tempest-react-native-sdk/http';

export const csrf = csrfHeaders({
  method: 'POST',
  url: 'https://api.example.com/api/orders',
  reference: 'https://api.example.com',
  csrf: { getToken: () => 'token-from-login' },
});
```

!!! info "Web difference: pass `getToken`"
    `CsrfOptions.cookieName` only works on web (it reads `document.cookie`). On
    Android/iOS, pass `csrf: { getToken }` with the token that came, say, in the login
    response body. Without a token the write goes out without the header and, in
    development, the SDK warns once.

## Recap

- `createApiClient` builds the client: absolute `baseURL`, `getToken`, `refresh` with a
  single replay, `onUnauthorized` to sign out, `getSessionEpoch` against responses from
  ended sessions.
- `retry` is off by default and only replays idempotent methods with status
  `0`/`408`/`425`/`429`/`5xx`; a `Retry-After` on the response (`error.retryAfter`)
  replaces the backoff for that wait.
- Failures are `TempestApiError` (`status`, `detail`, `code`, `requestId`, `retryAfter`, `fields`);
  `describeApiError` turns them into a sentence, `isAbortLikeError` filters out non-errors.
- Uploads: `api.upload` for the simple case, `uploadWithProgress` for a progress bar,
  `uploadPresignedPost` for storage, `createResumableUpload` for large files.
- On native, the client's `trustedOrigins` and `csrf` are ignored, and there is no
  `navigator.onLine` or `DOMException`.

Next: cache those responses with [`/query`](query.md).
