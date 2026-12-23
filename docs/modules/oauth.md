# OAuth

O módulo `tempest-react-native-sdk/oauth` traz o botão **Entrar com Google** e as peças
para terminar um login social do `tempest-fastapi-sdk`: ler o `code` e o `state` do
redirect, trocá-los por uma sessão e rodar essa troca uma vez só.

```tsx
import { GoogleSignIn, useOAuthCallback } from 'tempest-react-native-sdk/oauth';
```

## Instale as peers

```bash
npx expo install expo-auth-session expo-crypto
```

`expo-auth-session` abre a tela de consentimento no navegador do sistema
(ASWebAuthenticationSession no iOS, Custom Tabs no Android) e `expo-crypto` gera o PKCE e
o `nonce`. Para o popup fechar sozinho no **web**, instale também o `expo-web-browser` e
chame `WebBrowser.maybeCompleteAuthSession()` na rota de redirect.

!!! info "Diferença do web"
    No `tempest-react-sdk`, `<GoogleSignIn>` recebe o `GoogleLogin` do
    `@react-oauth/google` pela prop `component` e tem One Tap. Aqui o próprio SDK roda o
    fluxo com `expo-auth-session` (código + PKCE no Android/iOS, `id_token` no web), não
    existe `component` e One Tap não existe fora do navegador (`disableOneTap` é aceito e
    ignorado).

## O botão: `<GoogleSignIn>`

```tsx title="src/app/login.tsx"
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { GoogleSignIn, type OAuthCredential, type OAuthError } from 'tempest-react-native-sdk/oauth';

import { auth } from '@/lib/auth';

export default function LoginWithGoogle() {
  const [error, setError] = useState<string | null>(null);

  async function handleSuccess({ idToken }: OAuthCredential): Promise<void> {
    try {
      await auth.api.post('/api/auth/google', { body: { id_token: idToken }, skipAuth: true });
      router.replace('/');
    } catch {
      setError('O servidor recusou o login com Google.');
    }
  }

  function handleError(failure: OAuthError): void {
    setError(`${failure.provider}: ${failure.message}`);
  }

  return (
    <View style={{ gap: 12, padding: 24 }}>
      <GoogleSignIn
        clientId={{
          ios: '1234-abc.apps.googleusercontent.com',
          android: '1234-def.apps.googleusercontent.com',
          web: '1234-ghi.apps.googleusercontent.com',
        }}
        redirectUri="com.exemplo.app:/oauthredirect"
        onSuccess={handleSuccess}
        onError={handleError}
        text="continue_with"
        shape="pill"
        locale="pt-BR"
      />
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
    </View>
  );
}
```

Por partes:

- `clientId` aceita uma string ou um objeto `{ ios, android, web }` (`GoogleClientId`) —
  o Google emite um client id por plataforma. Sem id para a plataforma atual, o botão
  fica desabilitado.
- `onSuccess` recebe um `OAuthCredential` com o `idToken`. **Valide o token no backend**;
  o app só o repassa.
- `onError` recebe um `OAuthError` normalizado. Fechar o navegador **não** é erro: nenhum
  callback é chamado.
- Um `onSuccess` que lança ou rejeita (e um prompt que lança) também cai no `onError`,
  com `provider: "google"`, a mensagem do erro e o erro original em `raw` — nunca vira
  rejeição não tratada. Sem `onError`, a falha é descartada; o `try/catch` do exemplo
  continua sendo o jeito de dar uma mensagem própria à recusa do servidor.

### Props

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `clientId` | `GoogleClientId` | — | Client id OAuth, único ou por plataforma. |
| `onSuccess` | `(credential: OAuthCredential) => void \| Promise<void>` | — | Chamado com o ID token. |
| `onError` | `(error: OAuthError) => void` | — | Chamado com o erro normalizado — do provedor, do prompt ou de um `onSuccess` que lança. |
| `locale` | `TempestLocale` | idioma do `I18nProvider` | Idioma da tela de consentimento (enviado como `hl`) e do texto do botão. Sem provider e sem `locale`, o texto fica em inglês. |
| `label` | `string` | — | Texto do botão; vence o `text` e o catálogo (`tempest.googleSignIn.*`). |
| `theme` | `GoogleSignInTheme` | `"outline"` | `"filled_blue"`, `"filled_black"` ou `"outline"`. |
| `text` | `GoogleSignInText` | `"signin_with"` | `"signin_with"`, `"signup_with"`, `"continue_with"` ou `"signin"`. |
| `shape` | `GoogleSignInShape` | `"rectangular"` | `"rectangular"`, `"pill"`, `"circle"` ou `"square"`. |
| `size` | `GoogleSignInSize` | `"large"` | `"large"`, `"medium"` ou `"small"`. |
| `width` | `number` | — | Largura fixa em px. |
| `nonce` | `string` | gerado no web | Nonce copiado para o claim `nonce` do ID token. |
| `redirectUri` | `string` | por plataforma | Veja abaixo. |
| `scopes` | `string[]` | `["openid", "profile", "email"]` | Escopos pedidos. |
| `disableOneTap` | `boolean` | — | Aceito por paridade; sem efeito. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do `Pressable`. |

### O `redirectUri` de cada plataforma

| Plataforma | Padrão |
| --- | --- |
| iOS | O client id invertido: `com.googleusercontent.apps.<id>:/oauthredirect`. Registre esse scheme no app (por exemplo em `ios.infoPlist.CFBundleURLTypes`). |
| Android | **Nenhum.** Os clients Android do Google não aceitam redirect com scheme próprio, então o botão fica desabilitado até você passar um `redirectUri` que o seu client permita (ou usar o Google Sign-In nativo). |
| Web | A origem atual (`makeRedirectUri()`). |

!!! warning "No Android, passe `redirectUri`"
    Sem `redirectUri` o botão aparece desabilitado no Android. Isso não é bug: o Google
    recusa o redirect padrão. Configure um client que aceite o seu redirect.

!!! tip "Acessibilidade"
    O botão tem `accessibilityRole="button"` e `accessibilityState` com `disabled` e
    `busy`. Nos formatos só-ícone (`circle`/`square`) o texto vira o
    `accessibilityLabel`, então o leitor de tela continua dizendo o texto ("Fazer login com o Google" em pt-BR).

!!! info "Nonce"
    No web o Google exige `nonce` na resposta `id_token`; quando você não passa um, o SDK
    gera um aleatório. Para **verificar** o nonce no servidor, gere-o no backend e passe
    pela prop. No Android/iOS o nonce só é enviado quando você passa um.

### O que chega no `onSuccess` / `onError`

| `OAuthCredential` | Tipo | Descrição |
| --- | --- | --- |
| `idToken` | `string` | ID token (JWT) emitido pelo provedor. |
| `provider` | `string` | `"google"`. |
| `raw` | `unknown` | Resultado cru do `expo-auth-session`. |

| `OAuthError` | Tipo | Descrição |
| --- | --- | --- |
| `provider` | `string` | `"google"`. |
| `code` | `string \| undefined` | Código do provedor (ou o `type` do resultado). |
| `message` | `string` | Mensagem legível. |
| `raw` | `unknown` | Erro original. |

### Fechando o ciclo com o `auth`

O `login()` do [`createTempestAuth`](auth.md) envia **qualquer** objeto de credenciais ao
`loginPath`. Num app que só entra com Google, aponte o `loginPath` para a rota que troca
o `id_token` e o preset cuida de refresh, restauração e logout:

```tsx title="src/lib/auth.ts"
import { createTempestAuth } from 'tempest-react-native-sdk/auth';
import { GoogleSignIn } from 'tempest-react-native-sdk/oauth';

interface User {
  id: string;
  name: string;
}

export const googleAuth = createTempestAuth<User, { id_token: string }>({
  baseURL: 'https://api.exemplo.com',
  loginPath: '/api/auth/google',
  mePath: '/api/auth/me',
});

export function GoogleOnlyLogin() {
  return (
    <GoogleSignIn
      clientId="1234-abc.apps.googleusercontent.com"
      onSuccess={async ({ idToken }) => {
        await googleAuth.login({ id_token: idToken });
      }}
    />
  );
}
```

!!! tip "Senha **e** Google no mesmo app"
    O `loginPath` do preset fica com a senha; o Google troca o `id_token` na rota dele e
    entrega os tokens ao [`auth.setSession()`](auth.md#sessao-vinda-de-fora-do-login-setsession),
    que instala a sessão como o `login()` (refresh, restauração e logout seguem iguais):

    ```tsx
    import type { TempestTokenResponse } from 'tempest-react-native-sdk/auth';

    import { auth } from '@/lib/auth';

    export async function signInWithGoogle(idToken: string): Promise<void> {
      const tokens = await auth.api.post<TempestTokenResponse>('/api/auth/google', {
        body: { id_token: idToken },
        skipAuth: true,
      });
      await auth.setSession({ token: tokens.access_token, refreshToken: tokens.refresh_token });
    }
    ```

## Callback de provedor: `useOAuthCallback` + `exchangeOAuthCallback`

Para provedores em que o backend inicia o fluxo (GitHub, Microsoft…) o app recebe um
redirect com `code` e `state`. Com Expo Router, a rota de callback lê os parâmetros e faz
a troca:

```tsx title="src/app/oauth/github.tsx"
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import type { TempestTokenResponse } from 'tempest-react-native-sdk/auth';
import {
  exchangeOAuthCallback,
  OAuthCallbackError,
  useOAuthCallback,
} from 'tempest-react-native-sdk/oauth';
import { ErrorState } from 'tempest-react-native-sdk/ui';

import { auth } from '@/lib/auth';

export default function GitHubCallbackScreen() {
  const params = useLocalSearchParams<{ code?: string; state?: string; error?: string }>();
  const search: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string') search[key] = value;
  }

  const { loading, error } = useOAuthCallback<TempestTokenResponse>({
    exchange: () => exchangeOAuthCallback<TempestTokenResponse>(auth.api, 'github', { search }),
    onSuccess: async ({ access_token, refresh_token }) => {
      await auth.setSession({ token: access_token, refreshToken: refresh_token });
      router.replace('/');
    },
  });

  if (loading) return <ActivityIndicator style={{ flex: 1 }} />;
  if (error instanceof OAuthCallbackError && error.reason === 'provider_error') {
    return <ErrorState title="Login cancelado" description={error.providerError} />;
  }
  if (error) return <ErrorState title="Não foi possível entrar" error={error} />;
  return null;
}
```

### `useOAuthCallback`

Roda `exchange` **uma vez** por montagem lógica e guarda o resultado. O StrictMode
(montagem dupla em dev) e re-renders com callbacks inline não disparam uma segunda troca
— o que gastaria o `code`, que só vale uma vez. As versões mais novas de `onSuccess` e
`onError` são as chamadas.

| Opção | Tipo | Descrição |
| --- | --- | --- |
| `exchange` | `() => Promise<T>` | Troca a resposta do provedor por uma sessão. Chamado uma vez na montagem. |
| `onSuccess` | `(result: T) => void \| Promise<void>` | Chamado com o resultado. |
| `onError` | `(error: unknown) => void` | Chamado quando `exchange` rejeita. |

| Retorno | Tipo | Descrição |
| --- | --- | --- |
| `loading` | `boolean` | `true` enquanto a troca está pendente. |
| `data` | `T \| null` | Resultado, quando `status === "success"`. |
| `error` | `unknown` | Motivo, quando `status === "error"`. |
| `status` | `"pending" \| "success" \| "error"` | Estado agregado. |

### `exchangeOAuthCallback(api, provider, options)`

Envia `code` **e** `state` para `GET {prefix}/oauth/{provider}/callback` e devolve a
resposta de login do backend. A requisição sai com `credentials: "include"` (o cookie de
`state` é a outra metade da comparação), sem token e sem retry — um `code` só se resgata
uma vez.

| Opção de `ExchangeOAuthCallbackOptions` | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `prefix` | `string` | `"/auth"` | Onde o router de auth do backend está montado. |
| `search` | `string \| URLSearchParams \| Record<string, string>` | `window.location.search` no web | De onde ler o redirect. **Obrigatório no Android/iOS.** |
| `scrubUrl` | `boolean` | — | Repassado ao `readOAuthCallbackParams` (só web). |
| `signal` | `AbortSignal` | — | Cancela a troca. |
| `headers` | `Record<string, string>` | — | Cabeçalhos extras, por exemplo um `Cookie` de `state` capturado pelo app. |

O primeiro argumento é qualquer `OAuthExchangeClient` — um objeto com
`get(path, options)`: o `ApiClient` de `createApiClient` (inclusive o `auth.api`) ou o
`HttpClient` de `createHttpClient` (`/utils`). Com o `auth.api`, os tokens da resposta vão
direto para o `auth.setSession()`, como no exemplo acima.

!!! warning "Cookie de `state` no nativo"
    O cookie de `state` só viaja quando está no cookie jar do próprio React Native, isto é,
    quando o login começou por uma requisição do cliente HTTP do app (a que responde com
    `Set-Cookie` e a URL do provedor). Um cookie gravado dentro da sessão de navegador de
    auth (ASWebAuthenticationSession / Custom Tabs) mora em outro jar e não é enviado — e
    a checagem de `state` do backend falha. Comece o fluxo pelo cliente do app ou passe o
    cookie por `headers`.

### `readOAuthCallbackParams` e `OAuthCallbackError`

Para um backend que não é o `tempest-fastapi-sdk`, leia `code` e `state` você mesmo.
Aceita query string, URL completa (`meuapp://callback?code=…`), `URLSearchParams` ou um
objeto (como o `params` de um `AuthSessionResult`):

```tsx
import { OAuthCallbackError, readOAuthCallbackParams } from 'tempest-react-native-sdk/oauth';

export function parseRedirect(url: string): { code: string; state: string } | null {
  try {
    return readOAuthCallbackParams(url);
  } catch (error) {
    if (error instanceof OAuthCallbackError) {
      console.warn(error.reason, error.providerError);
      return null;
    }
    throw error;
  }
}

parseRedirect('meuapp://oauth/callback?code=abc&state=xyz');
```

`OAuthCallbackError` é lançado **antes** de qualquer requisição sair do aparelho:

| `reason` | Quando |
| --- | --- |
| `"provider_error"` | O redirect trouxe `error` (por exemplo `access_denied`); o valor fica em `providerError`. |
| `"missing_state"` | Sem `state` — aceitar abriria espaço para CSRF de login. |
| `"missing_code"` | Sem `code`. |

`ReadOAuthCallbackOptions.scrubUrl` só tem efeito no web, onde remove `code` e `state` da
barra de endereço com `history.replaceState`.

## Recapitulando

- `<GoogleSignIn>` roda o fluxo inteiro com `expo-auth-session` e entrega um `idToken`;
  cancelar não é erro, e um `onSuccess` que lança vai para o `onError`.
- No Android, passe `redirectUri`; no iOS, registre o scheme do client id invertido.
- Valide o `idToken` no backend, sempre.
- `useOAuthCallback` troca o `code` uma vez só, mesmo com StrictMode.
- `exchangeOAuthCallback` leva `code` **e** `state` e aceita o `auth.api` (ou um
  `HttpClient`); no nativo, passe `search`. Os tokens vão para o `auth.setSession()`.
- `OAuthCallbackError` recusa redirect incompleto antes da rede.

### Veja também

- [Auth](auth.md)
- [Access control](access-control.md)
