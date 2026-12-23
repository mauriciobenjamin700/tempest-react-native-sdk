# Auth

O módulo `tempest-react-native-sdk/auth` cuida da sessão do usuário no app: um store
tipado guardado no **Keychain/Keystore**, um guard de rota agnóstico de router, helpers de
JWT, deduplicação de refresh e o preset `createTempestAuth`, que liga tudo isso ao contrato
de autenticação do `tempest-fastapi-sdk`. 🔐

```tsx
import { createTempestAuth } from 'tempest-react-native-sdk/auth';
```

## Instale as peers

```bash
npx expo install expo-secure-store expo-crypto
```

`expo-secure-store` guarda token e refresh token no Keychain (iOS) e no Keystore
(Android). `expo-crypto` vem junto porque o preset usa o cliente de `/http`.

!!! info "Diferença do web"
    O `tempest-react-sdk` guarda a sessão em `localStorage`/`sessionStorage` e aceita
    refresh por cookie (`withCredentials`). No Android/iOS não existe cookie jar de
    navegador nem aba: o token vai para o armazenamento seguro do sistema, o refresh token
    viaja no **corpo** da requisição, e não há sincronização entre abas nem o motivo
    `"switch"`. Passkeys (`createPasskeyClient`, `usePasskey*`) não se aplicam no
    nativo.

## Store — `createAuthStore<TUser>`

`createAuthStore` cria um hook com o estado da sessão. Cada app passa o próprio `TUser`,
então o SDK não impõe modelo de usuário.

```tsx title="src/lib/auth-store.tsx"
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import { createAuthStore } from 'tempest-react-native-sdk/auth';

interface User {
  id: string;
  name: string;
}

export const useAuthStore = createAuthStore<User>({ name: 'meu-app-auth' });

function useAuthHydrated(): boolean {
  const [hydrated, setHydrated] = useState(useAuthStore.persist.hasHydrated());
  useEffect(() => useAuthStore.persist.onFinishHydration(() => setHydrated(true)), []);
  return hydrated;
}

export function Greeting() {
  const hydrated = useAuthHydrated();
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!hydrated) return <ActivityIndicator />;
  return <Text>{isAuthenticated ? `Olá, ${user?.name}` : 'Você não entrou'}</Text>;
}

export function signIn(): void {
  useAuthStore.getState().setSession({
    user: { id: '42', name: 'Ana' },
    token: 'eyJhbGciOi...',
  });
}
```

Por partes:

- `useAuthStore()` devolve o estado inteiro; `useAuthStore(selector)` devolve só a fatia,
  e o componente só re-renderiza quando ela muda.
- `useAuthStore.getState()` lê e age fora do React (num interceptor, num handler).
- `setSession`, `setUser`, `setToken` e `logout` gravam no armazenamento; `logout()` zera
  `user` e `token` e apaga a chave.

| Campo de `AuthState<TUser>` | Tipo | Descrição |
| --- | --- | --- |
| `user` | `TUser \| null` | Usuário atual. |
| `token` | `string \| null` | Access token atual. |
| `isAuthenticated` | `boolean` | `true` quando há `token` (o usuário pode ser `null`). |
| `setSession` | `({ user, token }) => void` | Instala usuário e token juntos. |
| `setUser` | `(user: TUser \| null) => void` | Troca só o usuário. |
| `setToken` | `(token: string \| null) => void` | Troca só o token. |
| `logout` | `() => void` | Limpa a sessão local. |

| Opção de `CreateAuthStoreOptions` | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `name` | `string` | `"tempest-auth"` | Chave usada no armazenamento. |
| `storage` | `StorageAdapter \| null` | `createSecureStorage()` | Onde persistir; `null` deixa só em memória. |
| `initialUser` | `TUser \| null` | `null` | Usuário inicial. |
| `initialToken` | `string \| null` | `null` | Token inicial. |

O hook também expõe `getState`, `setState({ user?, token? })`, `subscribe(listener)` e
`persist` (`AuthStorePersistApi`):

| Membro de `persist` | Descrição |
| --- | --- |
| `hasHydrated()` | `true` depois da primeira leitura do armazenamento (ou logo de cara com `storage: null`). |
| `onFinishHydration(listener)` | Chama `listener` quando a hidratação termina — na hora, se já terminou. Devolve a função de cancelar. |
| `rehydrate()` | Relê a sessão gravada. |

!!! warning "A sessão chega depois do primeiro render"
    O armazenamento seguro é **assíncrono**. No primeiro render `token` ainda é `null`,
    mesmo com sessão gravada. Segure a primeira tela até `persist.hasHydrated()`, como no
    `useAuthHydrated` acima, senão o guard manda para o login quem já estava logado.
    Uma sessão instalada antes da hidratação terminar é mantida: a cópia gravada nunca a
    sobrescreve.

!!! info "Diferença do web"
    No web `storage` é `"local" | "session"` e o store é Zustand. Aqui é um
    `StorageAdapter` e o store é implementado sobre `useSyncExternalStore`, com a mesma
    forma de chamada.

## Armazenamento seguro — `createSecureStorage`

`createSecureStorage` devolve um `StorageAdapter` (`getItem`/`setItem`/`removeItem`)
sobre o `expo-secure-store`. É o padrão do `createAuthStore` e do `createTempestAuth`;
você só o chama à mão para passar opções do Keychain, como exigir biometria.

```tsx
import * as SecureStore from 'expo-secure-store';
import { createAuthStore, createSecureStorage, toSecureStoreKey } from 'tempest-react-native-sdk/auth';

const biometricStorage = createSecureStorage({
  secureStoreOptions: {
    requireAuthentication: true,
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  },
});

export const useAuthStore = createAuthStore<{ id: string }>({ storage: biometricStorage });

toSecureStoreKey('tempest-auth:refresh-token');
```

| Opção de `SecureStorageOptions` | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `secureStoreOptions` | `SecureStore.SecureStoreOptions` | — | Repassado a toda chamada do `expo-secure-store` (serviço do Keychain, biometria, acessibilidade). |
| `fallback` | `StorageAdapter` | `createExpoStorage()` | Usado no **web**, onde não existe armazenamento seguro. |

`toSecureStoreKey(key)` troca todo caractere fora de `A-Z a-z 0-9 . - _` por `_`, porque o
`expo-secure-store` só aceita esses. O adapter já aplica isso em toda chave; a função é
exportada para você achar a chave real (por exemplo, `tempest-auth:refresh-token` vira
`tempest-auth_refresh-token`).

!!! warning "Web não é seguro"
    No web o adapter delega ao `fallback` (AsyncStorage → `localStorage`): a mesma
    exposição que o SDK web tem. `clear()` não existe no secure store e foi omitido.

## Guard — `AuthGuard`

`AuthGuard` é um gate agnóstico de router: renderiza `children` quando
`isAuthenticated` é `true` e `fallback` quando não. Com Expo Router, o `fallback` natural
é um `<Redirect>`.

```tsx title="src/app/(app)/_layout.tsx"
import { Redirect, Slot } from 'expo-router';
import { AuthGuard } from 'tempest-react-native-sdk/auth';

import { useAuthStore } from '@/lib/auth-store';

export default function ProtectedLayout() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return (
    <AuthGuard isAuthenticated={isAuthenticated} fallback={<Redirect href="/login" />}>
      <Slot />
    </AuthGuard>
  );
}
```

| Prop | Tipo | Descrição |
| --- | --- | --- |
| `isAuthenticated` | `boolean` | Se o usuário está autenticado. |
| `children` | `ReactNode` | O que renderizar autenticado. |
| `fallback` | `ReactNode` | O que renderizar sem autenticação (o redirect). |

!!! tip
    Combine com a hidratação: não renderize o guard antes de `persist.hasHydrated()`, ou
    o redirect dispara para quem tem sessão gravada.

## JWT — `decodeJWT` / `isJWTExpired`

```tsx
import { decodeJWT, isJWTExpired } from 'tempest-react-native-sdk/auth';

export function describeToken(token: string): string {
  if (isJWTExpired(token, 30)) return 'expirado (ou expira em menos de 30 s)';
  const { payload } = decodeJWT(token);
  const expiresAt = new Date((payload.exp ?? 0) * 1000);
  return `usuário ${payload.sub ?? '?'} até ${expiresAt.toLocaleTimeString()}`;
}
```

- `decodeJWT(token)` separa `header`, `payload` e `signature` (`DecodedJWT`). **Não
  verifica a assinatura** — isso é trabalho do backend. Lança `Error` quando o token não
  tem três segmentos ou o JSON é inválido.
- `isJWTExpired(token, leewaySeconds = 0)` devolve `true` quando `exp` já passou, falta,
  ou cai dentro da folga. Token malformado também conta como expirado (não lança).

!!! info "Diferença do web"
    Os claims são decodificados como **UTF-8** (o web lê Latin-1 via `atob`), então nomes
    acentuados chegam inteiros. Não precisa de `Buffer`: quando o motor não tem `atob`, o
    SDK decodifica base64 sozinho.

## Code-splitting — `lazyWithRetry`

`lazyWithRetry` é um `React.lazy` com novas tentativas e backoff exponencial, mais um
`preload()` para aquecer o import antes do render.

```tsx
import { Suspense } from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import { lazyWithRetry } from 'tempest-react-native-sdk/auth';

const ReportsScreen = lazyWithRetry(() => import('./ReportsScreen'), {
  retries: 4,
  initialDelay: 250,
});

export function ReportsEntry() {
  return (
    <Suspense fallback={<ActivityIndicator />}>
      <ReportsScreen />
    </Suspense>
  );
}

export function ReportsLink({ onOpen }: { onOpen: () => void }) {
  return (
    <Pressable onPressIn={() => void ReportsScreen.preload()} onPress={onOpen}>
      <Text>Relatórios</Text>
    </Pressable>
  );
}
```

| Opção de `LazyWithRetryOptions` | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `retries` | `number` | `3` | Total de tentativas, contando a primeira. |
| `initialDelay` | `number` | `400` | Espera antes da segunda tentativa, em ms; dobra a cada falha. |
| `reloadOnFinalFailure` | `boolean` | `true` | Só tem efeito no **web** (recarrega a página). No Android/iOS é ignorado. |

O retorno é um `PreloadableLazy<T>`: o componente lazy com `preload()`. Uma falha
esquecida pelo `preload()` deixa o próximo `preload()` tentar de novo.

!!! warning "Depois da falha final, crie outro componente"
    O `React.lazy` guarda a rejeição final no próprio payload: um error boundary que
    renderiza de novo o mesmo componente relança o erro sem tentar outra vez. Para tentar
    de novo, crie um novo `lazyWithRetry` (por exemplo, com `key` vindo do contador de
    reset do boundary). No nativo, o último erro chega ao error boundary mais próximo.

!!! tip
    No Metro, `import()` dinâmico costuma estar no mesmo bundle; o ganho real aparece com
    bundles divididos (web ou `async-require`). Mesmo assim, o `preload()` no
    `onPressIn` esconde o custo de avaliar o módulo.

## Refresh queue — `createRefreshQueue`

Quando várias requisições levam `401` juntas, cada uma quer renovar o token.
`createRefreshQueue` faz todas dividirem a mesma promise de refresh.

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
import { createAuthStore, createRefreshQueue } from 'tempest-react-native-sdk/auth';

interface User {
  id: string;
}

const useAuthStore = createAuthStore<User>();

async function refreshTokens(): Promise<void> {
  const response = await fetch('https://api.exemplo.com/api/auth/refresh', { method: 'POST' });
  if (!response.ok) throw new Error(`refresh falhou: ${response.status}`);
  const body = (await response.json()) as { access_token: string };
  useAuthStore.getState().setToken(body.access_token);
}

const refresh = createRefreshQueue(refreshTokens, {
  getToken: () => useAuthStore.getState().token,
});

export const api = createApiClient({
  baseURL: 'https://api.exemplo.com',
  getToken: () => useAuthStore.getState().token,
  refresh,
  onUnauthorized: () => useAuthStore.getState().logout(),
});
```

| Opção de `CreateRefreshQueueOptions` | Tipo | Descrição |
| --- | --- | --- |
| `getToken` | `() => string \| null \| undefined` | Lê o token que o refresh instala. Com ele, a fila pula um refresh cujo trabalho outro já fez. |

A função devolvida aceita um `RefreshQueueContext` opcional (`{ token }`, o token com que a
requisição rejeitada saiu). O `createApiClient` passa esse contexto sozinho:

- Com `getToken` e contexto: se o token da requisição já não é o atual, a rotação já
  aconteceu, e a chamada resolve na hora — a repetição pega o token novo.
- Com `getToken` e sem contexto (chamada à mão): pula enquanto o token emitido pelo último
  refresh ainda estiver instalado.
- Sem `getToken`: só junta chamadas que se sobrepõem no tempo.

!!! warning "Só dividir a promise não basta"
    Os `401` de uma rajada não chegam todos na mesma janela: os atrasados chegam depois de
    o primeiro refresh terminar e disparam outro. Passe `getToken` para que cinco (ou
    vinte) requisições expiradas façam exatamente um refresh.

!!! tip
    Se você usa o `createTempestAuth`, não precisa disto: o preset já faz refresh
    single-flight.

## O preset completo — `createTempestAuth`

`createTempestAuth` liga `createAuthStore` + `createApiClient` + `createSecureStorage` ao
contrato do `tempest-fastapi-sdk`: login, refresh, restauração, logout e o cliente HTTP já
autenticado.

```tsx title="src/lib/auth.ts"
import { createTempestAuth, type TempestSessionEnd } from 'tempest-react-native-sdk/auth';

export interface User {
  id: string;
  name: string;
  email: string;
}

export const auth = createTempestAuth<User>({
  baseURL: 'https://api.exemplo.com',
  mePath: '/api/auth/me',
  logoutPath: '/api/auth/logout',
  onSessionEnd: (reason: TempestSessionEnd) => {
    console.info('sessão encerrada:', reason);
  },
  onLogoutError: (error) => console.warn('revogação falhou', error),
});

export const api = auth.api;
```

| Opção de `CreateTempestAuthOptions<TUser>` | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `baseURL` | `string` | — | URL base da API. |
| `prefix` | `string` | — | Prefixo de caminho repassado ao `createApiClient`. |
| `loginPath` | `string` | `"/api/auth/login"` | Endpoint de login. |
| `refreshPath` | `string` | `"/api/auth/refresh"` | Endpoint de refresh. |
| `logoutPath` | `string` | — | Endpoint de revogação no servidor (opcional). |
| `onLogoutError` | `(error: unknown) => void` | — | Chamado quando a revogação remota falha. |
| `mePath` | `string` | — | Endpoint que carrega o usuário depois do login/restauração. |
| `storeName` | `string` | `"tempest-auth"` | Prefixo das chaves do store e do refresh token. |
| `storage` | `StorageAdapter \| null` | `createSecureStorage()` | Onde persistir sessão e refresh token; `null` = só memória. |
| `fetcher` | `typeof fetch` | `fetch` global | Repassado ao `createApiClient`. |
| `parseTokens` | `(data: unknown) => { token; refreshToken? }` | `defaultParseTokens` | Extrai os tokens da resposta. |
| `parseUser` | `(data: unknown) => TUser` | — | Converte o payload do `mePath` (ou do login, sem `mePath`). |
| `refreshBody` | `(refreshToken: string \| null) => unknown` | `{ refresh_token }` | Corpo enviado ao `refreshPath` e ao `logoutPath`. |
| `onSessionEnd` | `(reason: TempestSessionEnd) => void` | — | Chamado sempre que a sessão termina. |

O retorno (`TempestAuth<TUser, TCredentials>`):

| Membro | Descrição |
| --- | --- |
| `useAuthStore` | O hook do `createAuthStore` por trás do preset. |
| `api` | `ApiClient` que manda o Bearer, renova no `401` e encerra a sessão quando não dá. |
| `login(credentials)` | Faz login; resolve com o usuário (ou `null`). |
| `logout()` | Encerra a sessão local e, com `logoutPath`, revoga no servidor. |
| `refresh()` | Renova o access token (single-flight); resolve com o token novo. |
| `restore()` | Tenta restaurar a sessão pelo refresh token gravado. |
| `setSession({ token, refreshToken?, user? })` | Instala tokens obtidos fora do `login()` (OAuth, link mágico). Veja [`setSession()`](#sessao-vinda-de-fora-do-login-setsession). |
| `getToken()` | Access token atual ou `null`. |
| `sessionKey()` | Chave da sessão instalada (nova a cada login), ou `null`. |
| `isSessionKnown()` | `false` enquanto um login, refresh ou restore está em voo. |

`TCredentials` tem padrão `{ email: string; password: string }` e é o corpo enviado ao
`loginPath` como está. A resposta esperada é `TempestTokenResponse`
(`{ access_token, refresh_token?, token_type? }`).

### Login

```tsx title="src/app/login.tsx"
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { InvalidAuthResponseError } from 'tempest-react-native-sdk/auth';
import { isApiError } from 'tempest-react-native-sdk/http';
import { Button } from 'tempest-react-native-sdk/ui';

import { auth } from '@/lib/auth';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      await auth.login({ email, password });
      router.replace('/');
    } catch (cause) {
      if (cause instanceof InvalidAuthResponseError) {
        setError('O servidor respondeu sem access_token.');
      } else if (isApiError(cause) && cause.status === 401) {
        setError('E-mail ou senha inválidos.');
      } else {
        setError('Não foi possível entrar. Tente de novo.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 12, padding: 24 }}>
      <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" placeholder="E-mail" />
      <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="Senha" />
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      <Button label="Entrar" onPress={() => void submit()} disabled={busy} />
    </View>
  );
}
```

O `login()` segue esta ordem:

1. `POST loginPath` com as credenciais, sem token (`skipAuth`).
2. `parseTokens` valida a resposta; sem `access_token` válido lança
   `InvalidAuthResponseError`.
3. Carrega o usuário: `GET mePath` com o token novo, passando por `parseUser` quando
   existe; sem `mePath`, `parseUser(respostaDoLogin)` ou `null`.
4. Só então **commita**: grava o refresh token (ou apaga o antigo, se a resposta não
   trouxe um) e instala `{ user, token }` no store (ou só o token, quando o usuário é
   `null`).

Se o passo 1, 2 ou 3 falha, nada é instalado: não existe sessão pela metade
(`{ token, user: null }`) por causa de um `/me` quebrado. Se um `logout()` acontecer
enquanto o login está em voo, o login rejeita com `SessionSupersededError` e não instala
nada.

### Refresh single-flight

`refresh()` (e o refresh automático do `api` num `401`) compartilham **uma** promise em
voo: dez requisições expiradas juntas fazem um único `POST refreshPath`. O refresh:

1. Lê o refresh token (memória, depois armazenamento). Sem nenhum, encerra a sessão com
   `"refresh-failed"` e lança `InvalidAuthResponseError`.
2. `POST refreshPath` com `refreshBody(refreshToken)`.
3. Valida com `parseTokens`, grava o refresh token rotacionado e instala o access token.

Quando o refresh falha, o SDK separa a falha **passageira** (o servidor de auth não
deu uma resposta útil, então a sessão pode continuar válida) da **definitiva** (o
servidor recusou o refresh token):

| Erro | Tipo | O que acontece com a sessão |
| --- | --- | --- |
| Rede (`TypeError` do `fetch`, erro com `isNetworkError`) | Passageira | **Mantida**. O erro sobe para quem chamou. |
| Timeout ou abort (`TimeoutError`/`AbortError`, `TempestApiError` de `status: 0`) | Passageira | **Mantida**. |
| `408`, `429` ou qualquer `5xx` | Passageira | **Mantida**. |
| `400`, `401`, `403`, `404`, `422` ou outro `4xx` | Definitiva | Encerrada, `onSessionEnd("refresh-failed")`. |
| Resposta sem `access_token` (`InvalidAuthResponseError`) | Definitiva | Encerrada, `onSessionEnd("refresh-failed")`. |
| Qualquer outro erro inesperado | Definitiva | Encerrada, `onSessionEnd("refresh-failed")`. |
| Logout/login durante o refresh | — | Nada é instalado; rejeita com `SessionSupersededError`. |

A regra é a mesma para o `refresh()` que você chama, para o `restore()` e para o refresh
automático do `api`. Quando uma requisição leva `401` e o refresh que ela dispara falha:

- **De forma passageira:** a sessão fica como estava e a requisição rejeita com o `401`
  original. Nada de `onSessionEnd`: o próximo `401` tenta renovar de novo.
- **De forma definitiva:** a sessão termina com `onSessionEnd("refresh-failed")` e a
  requisição rejeita com o `401` original.

Já um `401` na **repetição**, enviada com o token novo, encerra a sessão com
`onSessionEnd("unauthorized")` — o servidor recusou um token recém-emitido. Isso vale
mesmo que outro refresh concorrente (iniciado com o token antigo) tenha falhado de forma
passageira ao mesmo tempo.

!!! tip "Sem rede, o usuário continua logado"
    Um `401` seguido de um refresh que cai por falta de sinal, `502` ou `429` não desloga
    ninguém: trate o `401` da requisição como "tente de novo depois". Só uma recusa do
    servidor de auth (ou um token novo também recusado) manda o usuário para o login.

### Restaurar no boot — `restore()`

No Android/iOS não há cookie: quem traz a sessão de volta depois que o app fecha é o
refresh token gravado no Keychain/Keystore. Chame `restore()` no layout raiz:

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { auth } from '@/lib/auth';

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const boot = async (): Promise<void> => {
      await new Promise<void>((resolve) => {
        auth.useAuthStore.persist.onFinishHydration(resolve);
      });
      await auth.restore();
      setReady(true);
    };
    void boot();
  }, []);

  if (!ready) return <ActivityIndicator style={{ flex: 1 }} />;
  return <Stack />;
}
```

O que `restore()` faz, exatamente:

1. Sem refresh token gravado, resolve `null` e não toca em nada.
2. Renova pelo **mesmo** single-flight do `refresh()`, e grava o refresh token
   rotacionado e o access token **antes** de buscar o usuário. Uma requisição repetida
   depois de um `401` durante a restauração já vê o token novo, e um refresh token
   rotacionado nunca se perde.
3. Com `mePath`, busca o usuário e instala `{ user, token }`.

E a semântica offline:

| Situação | Sessão | `restore()` resolve |
| --- | --- | --- |
| Refresh e `mePath` respondem | Restaurada com usuário novo | o usuário |
| Sem `mePath` | Token renovado instalado | `null` |
| Recusa definitiva no refresh (`4xx` fora `408`/`429`, ou resposta malformada) | Encerrada (`"refresh-failed"`) | `null` |
| `401`/`403` ou resposta malformada no `mePath` | Encerrada (`"refresh-failed"`) | `null` |
| Rede, timeout, `408`, `429` ou `5xx` no refresh | **Mantida** como estava gravada | `null` |
| Rede ou `5xx` só no `mePath` | Token rotacionado fica instalado; o usuário que o store já tinha é mantido | `null` |

!!! warning "`null` não quer dizer “sem sessão”"
    `restore()` só devolve o usuário quando `mePath` está configurado e respondeu. Para
    saber se há sessão, olhe `auth.getToken() !== null` (ou
    `useAuthStore((s) => s.isAuthenticated)`). Abrir o app sem rede **não** desloga
    ninguém.

`restore()` nunca rejeita: toda falha vira `null`. Duas chamadas simultâneas dividem a
mesma promise.

### Logout

`logout()`:

1. Espera qualquer refresh ou restore em voo terminar — assim um token rotacionado no meio
   do caminho não sobrevive ao logout.
2. Lê o refresh token, limpa o store e apaga o refresh token do armazenamento, e chama
   `onSessionEnd("logout")`.
3. Com `logoutPath`, faz `POST logoutPath` com `refreshBody(refreshToken)`. Se falhar,
   chama `onLogoutError(error)` — **não** rejeita, porque a sessão local já acabou.

| `TempestSessionEnd` | Quando |
| --- | --- |
| `"logout"` | `logout()` foi chamado. |
| `"refresh-failed"` | O refresh falhou de forma definitiva (`4xx` fora `408`/`429`, resposta malformada) ou não havia refresh token. |
| `"unauthorized"` | O `api` recebeu `401` na repetição com o token novo, com sessão instalada. |

### Sessão vinda de fora do `login()` — `setSession()`

Tokens que não saíram do `loginPath` — a troca de um callback OAuth, um link mágico, um
cadastro que já devolve tokens — entram pelo `setSession`. Ele instala a sessão do mesmo
jeito que o `login()`: grava o refresh token (ou apaga o anterior, quando não vem um),
atualiza o store e avisa quem está inscrito nele.

```tsx title="src/lib/sign-in-with-link.ts"
import type { TempestTokenResponse } from 'tempest-react-native-sdk/auth';

import { auth, type User } from '@/lib/auth';

export async function signInWithMagicLink(linkToken: string): Promise<User | null> {
  const tokens = await auth.api.post<TempestTokenResponse>('/api/auth/magic-link/redeem', {
    body: { token: linkToken },
    skipAuth: true,
  });
  return auth.setSession({ token: tokens.access_token, refreshToken: tokens.refresh_token });
}
```

| Campo de `TempestSessionInput<TUser>` | Tipo | Descrição |
| --- | --- | --- |
| `token` | `string` | O access token. Vazio lança `InvalidAuthResponseError`. |
| `refreshToken` | `string` | O refresh token, quando o fluxo emitiu um. Sem ele, o anterior é apagado. |
| `user` | `TUser \| null` | O usuário. Omitido, vem do `mePath` (pelo `parseUser`, se houver); sem `mePath`, só o token é instalado. |

- Resolve com o usuário instalado (ou `null`). Se o `mePath` falha, nada é instalado e a
  promise rejeita.
- A sessão nova ganha uma época nova: um refresh, restore ou login da sessão anterior que
  ainda estava em voo **não** sobrescreve os tokens dela — rejeita com
  `SessionSupersededError`.
- Um `logout()` enquanto o usuário carrega faz o `setSession` rejeitar com
  `SessionSupersededError`, sem instalar nada.

### Chave da sessão — `sessionKey()`

`sessionKey()` devolve uma chave da sessão instalada, ou `null` deslogado. Cada sessão
(`login()`, `setSession()`, a restaurada na abertura do app) ganha uma chave nova, que se
mantém nas rotações de token: ela identifica "este login", não "este token". Passe o
próprio `auth` para o [`withSession`](#amarrar-uma-promise-a-sessao-withsession), ou use a
chave para separar cache e uploads por sessão.

!!! info "Diferença do web"
    No web a chave (a *lineage* da sessão) é gravada, para que abas e recarregamentos
    concordem. No nativo há um processo só: a chave vive em memória, e reabrir o app gera
    outra.

### Sessão conhecida — `isSessionKnown()`

`isSessionKnown()` é `false` enquanto um `login()`, `refresh()` ou `restore()` está em
voo, e `true` no resto (logado ou não). Use para não gravar dado "por conta" enquanto o
dono da sessão ainda está sendo decidido.

### Erros — `InvalidAuthResponseError` e `defaultParseTokens`

`defaultParseTokens(data)` é o parser padrão: exige um objeto com `access_token` string
não vazia e aceita `refresh_token` opcional (string vazia vira `undefined`). Qualquer
outra coisa lança `InvalidAuthResponseError`. Se o seu backend usa outros nomes, passe
seu `parseTokens` e lance o mesmo erro:

```tsx
import { createTempestAuth, InvalidAuthResponseError } from 'tempest-react-native-sdk/auth';

function parseTokens(data: unknown): { token: string; refreshToken?: string } {
  const body = (data ?? {}) as { token?: unknown; refresh?: unknown };
  if (typeof body.token !== 'string' || body.token === '') {
    throw new InvalidAuthResponseError('A resposta não trouxe "token".');
  }
  return {
    token: body.token,
    refreshToken: typeof body.refresh === 'string' ? body.refresh : undefined,
  };
}

export const legacyAuth = createTempestAuth<{ id: string }>({
  baseURL: 'https://legado.exemplo.com',
  loginPath: '/session',
  refreshPath: '/session/refresh',
  refreshBody: (refreshToken) => ({ refresh: refreshToken }),
  parseTokens,
});
```

Capture com `instanceof InvalidAuthResponseError` (veja o `LoginScreen` acima). Os erros
HTTP chegam como `TempestApiError` — teste com `isApiError(error)` de
[`/http`](http.md).

## Amarrar uma promise à sessão — `withSession`

Uma requisição da conta A que responde depois que B entrou não pode pintar a tela de B.
`withSession(scope, fn)` embrulha `fn`: se a chave da sessão mudou quando a operação
termina, o resultado (ou erro) é descartado e a chamada rejeita com
`SessionSupersededError`.

```tsx
import { SessionSupersededError, withSession } from 'tempest-react-native-sdk/auth';

import { auth } from '@/lib/auth';

interface Invoice {
  id: string;
  total: number;
}

export const loadInvoices = withSession(auth, () => auth.api.get<Invoice[]>('/api/invoices'));

export async function refreshInvoices(onData: (rows: Invoice[]) => void): Promise<void> {
  try {
    onData(await loadInvoices());
  } catch (error) {
    if (error instanceof SessionSupersededError) return;
    throw error;
  }
}
```

- O escopo é o próprio `auth`: o `sessionKey()` dele muda a cada login. Sem o preset,
  passe qualquer `SessionScope` (um objeto com `sessionKey(): string | null`), como o id
  do usuário de um `createAuthStore` seu.
- Operação iniciada **deslogada** (`sessionKey()` devolve `null`) não é vigiada.
- `SessionSupersededError` é um **abort**, não uma falha: ignore-o. O `ErrorState` de
  `/ui` já não renderiza nada para ele (compara pelo nome).

## Recapitulando

- `createAuthStore` guarda `{ user, token }` no Keychain/Keystore; espere
  `persist.hasHydrated()` antes da primeira tela.
- `createSecureStorage` é o adapter seguro; `toSecureStoreKey` mostra a chave real.
- `AuthGuard` decide entre `children` e `fallback` — com Expo Router, um `<Redirect>`.
- `decodeJWT` não verifica assinatura; `isJWTExpired` trata token ruim como expirado.
- `lazyWithRetry` tenta de novo com backoff e oferece `preload()`.
- `createRefreshQueue` com `getToken` faz uma rajada de `401` virar um refresh só.
- `createTempestAuth` faz login sem sessão pela metade, refresh single-flight, `restore()`
  que não desloga offline e `logout()` que espera o refresh em voo.
- Refresh que falha por rede, timeout, `408`, `429` ou `5xx` mantém a sessão (a requisição
  rejeita com o `401` original); só uma recusa definitiva ou um `401` com o token novo desloga.
- `setSession()` instala tokens de OAuth ou link mágico como o `login()`, e uma sessão
  nova nunca é sobrescrita por um refresh da anterior.
- `withSession(auth, fn)` + `SessionSupersededError` impedem resposta de uma conta cair na
  tela de outra; `sessionKey()` muda a cada login.

### Veja também

- [Dados com /http e /query](../tutorial/data.md)
- [OAuth](oauth.md) e [Access control](access-control.md)
- [APIs de plataforma](../tutorial/platform-apis.md)
