# OAuth

The `tempest-react-native-sdk/oauth` module brings the **Sign in with Google** button and
the pieces to finish a `tempest-fastapi-sdk` social login: read `code` and `state` from the
redirect, exchange them for a session, and run that exchange only once.

```tsx
import { GoogleSignIn, useOAuthCallback } from 'tempest-react-native-sdk/oauth';
```

## Install the peers

```bash
npx expo install expo-auth-session expo-crypto
```

`expo-auth-session` opens the consent screen in the system browser
(ASWebAuthenticationSession on iOS, Custom Tabs on Android) and `expo-crypto` generates
PKCE and the `nonce`. For the popup to close by itself on **web**, also install
`expo-web-browser` and call `WebBrowser.maybeCompleteAuthSession()` in the redirect route.

!!! info "Difference from web"
    In `tempest-react-sdk`, `<GoogleSignIn>` receives `@react-oauth/google`'s
    `GoogleLogin` through the `component` prop and supports One Tap. Here the SDK runs the
    flow itself with `expo-auth-session` (code + PKCE on Android/iOS, `id_token` on web),
    there is no `component`, and One Tap does not exist outside the browser
    (`disableOneTap` is accepted and ignored).

## The button: `<GoogleSignIn>`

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
      setError('The server refused the Google sign-in.');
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
        redirectUri="com.example.app:/oauthredirect"
        onSuccess={handleSuccess}
        onError={handleError}
        text="continue_with"
        shape="pill"
        locale="en-US"
      />
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
    </View>
  );
}
```

Step by step:

- `clientId` takes a string or an `{ ios, android, web }` object (`GoogleClientId`) —
  Google issues one client id per platform. Without an id for the current platform, the
  button is disabled.
- `onSuccess` receives an `OAuthCredential` with the `idToken`. **Validate the token on
  the backend**; the app only forwards it.
- `onError` receives a normalized `OAuthError`. Closing the browser is **not** an error:
  no callback is called.
- An `onSuccess` that throws or rejects (and a prompt that throws) also lands in
  `onError`, with `provider: "google"`, the error message and the original error in
  `raw` — never an unhandled rejection. Without `onError`, the failure is dropped; the
  example's `try/catch` is still how you give the server refusal a message of your own.

### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `clientId` | `GoogleClientId` | — | OAuth client id, single or per platform. |
| `onSuccess` | `(credential: OAuthCredential) => void \| Promise<void>` | — | Called with the ID token. |
| `onError` | `(error: OAuthError) => void` | — | Called with the normalized error — from the provider, the prompt or an `onSuccess` that throws. |
| `locale` | `TempestLocale` | the `I18nProvider` language | Language of the consent screen (sent as `hl`) and of the button text. With no provider and no `locale`, the text stays English. |
| `label` | `string` | — | Button text; wins over `text` and the catalog (`tempest.googleSignIn.*`). |
| `theme` | `GoogleSignInTheme` | `"outline"` | `"filled_blue"`, `"filled_black"` or `"outline"`. |
| `text` | `GoogleSignInText` | `"signin_with"` | `"signin_with"`, `"signup_with"`, `"continue_with"` or `"signin"`. |
| `shape` | `GoogleSignInShape` | `"rectangular"` | `"rectangular"`, `"pill"`, `"circle"` or `"square"`. |
| `size` | `GoogleSignInSize` | `"large"` | `"large"`, `"medium"` or `"small"`. |
| `width` | `number` | — | Fixed width in px. |
| `nonce` | `string` | generated on web | Nonce copied into the ID token's `nonce` claim. |
| `redirectUri` | `string` | per platform | See below. |
| `scopes` | `string[]` | `["openid", "profile", "email"]` | Requested scopes. |
| `disableOneTap` | `boolean` | — | Accepted for parity; no effect. |
| `style` | `StyleProp<ViewStyle>` | — | `Pressable` style. |

### Each platform's `redirectUri`

| Platform | Default |
| --- | --- |
| iOS | The reversed client id: `com.googleusercontent.apps.<id>:/oauthredirect`. Register that scheme in the app (for example in `ios.infoPlist.CFBundleURLTypes`). |
| Android | **None.** Google's Android clients reject custom-scheme redirects, so the button stays disabled until you pass a `redirectUri` your client allows (or use native Google Sign-In). |
| Web | The current origin (`makeRedirectUri()`). |

!!! warning "On Android, pass `redirectUri`"
    Without `redirectUri` the button renders disabled on Android. That is not a bug:
    Google refuses the default redirect. Configure a client that accepts your redirect.

!!! tip "Accessibility"
    The button has `accessibilityRole="button"` and an `accessibilityState` with
    `disabled` and `busy`. In icon-only shapes (`circle`/`square`) the text becomes the
    `accessibilityLabel`, so screen readers still say the text ("Sign in with Google" in English).

!!! info "Nonce"
    On web Google requires a `nonce` for the `id_token` response; when you pass none, the
    SDK generates a random one. To **verify** the nonce server-side, mint it on the
    backend and pass it in. On Android/iOS the nonce is only sent when you pass one.

### What reaches `onSuccess` / `onError`

| `OAuthCredential` | Type | Description |
| --- | --- | --- |
| `idToken` | `string` | Provider-issued ID token (JWT). |
| `provider` | `string` | `"google"`. |
| `raw` | `unknown` | Raw `expo-auth-session` result. |

| `OAuthError` | Type | Description |
| --- | --- | --- |
| `provider` | `string` | `"google"`. |
| `code` | `string \| undefined` | Provider code (or the result `type`). |
| `message` | `string` | Human-readable message. |
| `raw` | `unknown` | Original error. |

### Closing the loop with `auth`

[`createTempestAuth`](auth.md)'s `login()` sends **any** credentials object to
`loginPath`. In a Google-only app, point `loginPath` at the route that exchanges the
`id_token`, and the preset handles refresh, restore and logout:

```tsx title="src/lib/auth.ts"
import { createTempestAuth } from 'tempest-react-native-sdk/auth';
import { GoogleSignIn } from 'tempest-react-native-sdk/oauth';

interface User {
  id: string;
  name: string;
}

export const googleAuth = createTempestAuth<User, { id_token: string }>({
  baseURL: 'https://api.example.com',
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

!!! tip "Password **and** Google in the same app"
    The preset's `loginPath` stays with the password; Google exchanges the `id_token` on
    its own route and hands the tokens to
    [`auth.setSession()`](auth.md#a-session-from-outside-login-setsession), which installs
    the session like `login()` does (refresh, restore and logout work the same):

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

## Provider callback: `useOAuthCallback` + `exchangeOAuthCallback`

For providers whose flow the backend starts (GitHub, Microsoft…), the app receives a
redirect with `code` and `state`. With Expo Router, the callback route reads the params
and runs the exchange:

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
    return <ErrorState title="Sign-in cancelled" description={error.providerError} />;
  }
  if (error) return <ErrorState title="Could not sign in" error={error} />;
  return null;
}
```

### `useOAuthCallback`

Runs `exchange` **once** per logical mount and keeps the result. StrictMode (double mount
in dev) and re-renders with inline callbacks don't trigger a second exchange — which would
spend the single-use `code`. The newest `onSuccess` and `onError` are the ones called.

| Option | Type | Description |
| --- | --- | --- |
| `exchange` | `() => Promise<T>` | Exchanges the provider response for a session. Called once on mount. |
| `onSuccess` | `(result: T) => void \| Promise<void>` | Called with the result. |
| `onError` | `(error: unknown) => void` | Called when `exchange` rejects. |

| Return | Type | Description |
| --- | --- | --- |
| `loading` | `boolean` | `true` while the exchange is pending. |
| `data` | `T \| null` | Result, when `status === "success"`. |
| `error` | `unknown` | Reason, when `status === "error"`. |
| `status` | `"pending" \| "success" \| "error"` | Aggregated state. |

### `exchangeOAuthCallback(api, provider, options)`

Sends `code` **and** `state` to `GET {prefix}/oauth/{provider}/callback` and returns the
backend's login response. The request goes out with `credentials: "include"` (the state
cookie is the other half of the comparison), without a token and without retry — a `code`
redeems once.

| `ExchangeOAuthCallbackOptions` option | Type | Default | Description |
| --- | --- | --- | --- |
| `prefix` | `string` | `"/auth"` | Where the backend's auth router is mounted. |
| `search` | `string \| URLSearchParams \| Record<string, string>` | `window.location.search` on web | Where to read the redirect from. **Required on Android/iOS.** |
| `scrubUrl` | `boolean` | — | Forwarded to `readOAuthCallbackParams` (web only). |
| `signal` | `AbortSignal` | — | Aborts the exchange. |
| `headers` | `Record<string, string>` | — | Extra headers, for example a `state` `Cookie` the app captured. |

The first argument is any `OAuthExchangeClient` — an object with `get(path, options)`:
the `ApiClient` from `createApiClient` (`auth.api` included) or the `HttpClient` from
`createHttpClient` (`/utils`). With `auth.api`, the response tokens go straight to
`auth.setSession()`, as in the example above.

!!! warning "State cookie on native"
    The state cookie only travels when it sits in React Native's own cookie jar, i.e. when
    the login was started by a request from the app's HTTP client (the one answering with
    `Set-Cookie` and the provider URL). A cookie set inside the auth browser session
    (ASWebAuthenticationSession / Custom Tabs) lives in a separate jar and is not sent —
    and the backend's state check fails. Start the flow from the app's client, or pass
    the cookie through `headers`.

### `readOAuthCallbackParams` and `OAuthCallbackError`

For a backend that is not `tempest-fastapi-sdk`, read `code` and `state` yourself. It takes
a query string, a full URL (`myapp://callback?code=…`), `URLSearchParams` or an object
(such as the `params` of an `AuthSessionResult`):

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

parseRedirect('myapp://oauth/callback?code=abc&state=xyz');
```

`OAuthCallbackError` is thrown **before** any request leaves the device:

| `reason` | When |
| --- | --- |
| `"provider_error"` | The redirect carried `error` (for example `access_denied`); the value is in `providerError`. |
| `"missing_state"` | No `state` — accepting it would open the door to login CSRF. |
| `"missing_code"` | No `code`. |

`ReadOAuthCallbackOptions.scrubUrl` only acts on web, where it removes `code` and `state`
from the address bar with `history.replaceState`.

## Recap

- `<GoogleSignIn>` runs the whole flow with `expo-auth-session` and hands you an
  `idToken`; cancelling is not an error, and an `onSuccess` that throws goes to
  `onError`.
- On Android, pass `redirectUri`; on iOS, register the reversed client id scheme.
- Always validate the `idToken` on the backend.
- `useOAuthCallback` exchanges the `code` once, even under StrictMode.
- `exchangeOAuthCallback` carries `code` **and** `state` and accepts `auth.api` (or an
  `HttpClient`); on native, pass `search`. The tokens go to `auth.setSession()`.
- `OAuthCallbackError` refuses an incomplete redirect before hitting the network.

### See also

- [Auth](auth.md)
- [Access control](access-control.md)
