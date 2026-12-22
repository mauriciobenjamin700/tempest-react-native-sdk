# Router

The `tempest-react-native-sdk/router` module brings what every app repeats on top of **Expo
Router**: protecting screens (`RouteGuard`), returning to where the user was after signing
in (`useReturnTo`) and keeping screen state in the route params (`useUrlState`).

```tsx
import { RouteGuard, useReturnTo, useUrlState } from 'tempest-react-native-sdk/router';
```

`expo-router` already is a required peer of the SDK, so `/router` needs nothing beyond what
you installed in [Installation](../installation.md).

!!! info "Difference from web"
    `tempest-react-sdk` wraps React Router (`AppRouter`, `defineRoutes`, `Link`,
    `useNavigate`...). On native, Expo Router's file-based routing replaces all of that:
    the routes are the files in `src/app/` and navigation is `router.push`/`Link` from
    `expo-router`. The SDK keeps only the API that does not exist there: `RouteGuard`,
    `useReturnTo` and `useUrlState`, with the same names and props as the web.

## `RouteGuard`

A declarative guard: renders its children when `when` is `true`, redirects when it is
`false` and holds (renders `fallback`) when it is `'pending'`. Its natural place is a
group's `_layout.tsx`, around `<Slot />` or `<Stack />`.

```tsx title="src/app/(app)/_layout.tsx"
import { Stack } from 'expo-router';

import { RouteGuard, type RouteGuardResult } from 'tempest-react-native-sdk/router';
import { BootScreen } from 'tempest-react-native-sdk/layouts';

function useSession(): { status: 'loading' | 'signed-in' | 'signed-out' } {
  return { status: 'signed-in' };
}

export default function AppLayout() {
  const { status } = useSession();
  const when: RouteGuardResult = status === 'loading' ? 'pending' : status === 'signed-in';

  return (
    <RouteGuard when={when} redirectTo="/login" preserveFrom fallback={<BootScreen label="Loading" />}>
      <Stack />
    </RouteGuard>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `when` | `RouteGuardResult` (`boolean \| 'pending'`) | — | `true` renders, `false` redirects, `'pending'` shows `fallback`. |
| `fallback` | `ReactNode` | `null` | Shown while `when` is `'pending'`. |
| `redirectTo` | `string` | `'/'` | Where to go when `when` is `false`. |
| `replace` | `boolean` | `true` | Replaces the current screen instead of pushing one. |
| `preserveFrom` | `boolean` | `false` | Sends the blocked route in the `from` param so the login screen can return with `useReturnTo`. |
| `children` | `ReactNode` | — | The protected content. |

!!! tip "Use the third state"
    While the session is read from storage, answer `'pending'`. With `false` in the
    meantime, a signed-in user would be sent to the login screen for an instant; with
    `true`, the protected screen would show to someone who is not signed in.

!!! info "Difference from web"
    Expo Router has no navigation state, so `preserveFrom` sends the blocked route as a
    search param: `/login?from=%2Forders%3Fpage%3D2`. The redirect runs when the screen
    gains focus, like Expo Router's own `<Redirect>`. To protect whole groups, Expo
    Router's `Stack.Protected` is the native alternative; `RouteGuard` keeps the web API.

!!! warning "`redirectTo` is a `string`"
    For parity with the web, `redirectTo` is not an `Href`. With `typedRoutes` on, the SDK
    casts it internally, so a wrong path is not caught by TypeScript. Double-check the
    target.

## `useReturnTo`

On the login screen, tells where to go back after signing in. It reads the `from` param
written by `<RouteGuard preserveFrom>` and returns it only when it is an **in-app** path;
anything else (missing, an absolute URL, `//host`, `javascript:`) becomes the `fallback`.

```tsx title="src/app/login.tsx"
import { router } from 'expo-router';

import { useReturnTo } from 'tempest-react-native-sdk/router';
import { Button, Page } from 'tempest-react-native-sdk/ui';

async function signIn(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 500));
}

export default function LoginScreen() {
  const returnTo = useReturnTo('/home');

  return (
    <Page title="Sign in">
      <Button
        label="Sign in"
        onPress={async () => {
          await signIn();
          router.replace(returnTo);
        }}
      />
    </Page>
  );
}
```

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `fallback` | `string` | `'/'` | Destination when there is no valid `from`. |

It returns a `string` that starts with a single `/` and holds no control character or
backslash, safe to hand to `router.replace`. The type is `Href & string`: `string` without
typed routes and the app's routes with them on, so it goes straight into `router.replace`
with no `as Href`. It is a cast, like `RouteGuard`'s `redirectTo`: the hook guarantees the
path is in-app, not that it is one of your routes.

!!! tip "Why validate"
    Without the check, `/login?from=https://evil.example` would make the app open an
    external URL right after signing in (open redirect). The hook refuses it for you.

## `useUrlState`

Screen state (page, search, filters, sort) kept in the **route params** and typed by its
defaults. It survives deep links and coming back to the screen, and can be shared as a
link on the web.

```tsx title="src/app/orders.tsx"
import { useUrlState } from 'tempest-react-native-sdk/router';
import { Button, Input, Pagination, Stack } from 'tempest-react-native-sdk/ui';

export default function OrdersScreen() {
  const { state, set, reset } = useUrlState({
    search: '',
    page: 1,
    archived: false,
  });

  return (
    <Stack gap={3}>
      <Input
        label="Search"
        value={state.search}
        onChangeText={(search) => set({ search, page: null })}
      />
      <Button
        label={state.archived ? 'Hide archived' : 'Show archived'}
        variant="secondary"
        onPress={() => set({ archived: !state.archived })}
      />
      <Pagination locale="en" page={state.page} totalPages={10} onPageChange={(page) => set({ page })} />
      <Button label="Clear filters" variant="ghost" onPress={() => reset()} />
    </Stack>
  );
}
```

| Return | Type | Description |
| --- | --- | --- |
| `state` | `UrlState<T>` | Parsed values, defaults filled in. Stable until the params change. |
| `set` | `(patch: UrlStatePatch<T>, options?) => void` | Merges a patch. `null`, or a value equal to the default, removes the param. |
| `reset` | `(keys?: (keyof T)[], options?) => void` | Removes the given keys (all of them without an argument). |

Rules, the same as on the web:

- Each value's type comes from its default (`string`, `number` or `boolean`). A value that
  does not parse (`?page=abc`) falls back to the default.
- A value equal to its default leaves the URL, keeping it short.
- Params you did not declare are left untouched.
- Several `set` calls in the same tick become **one** update.

!!! tip "Boolean default without `as boolean`"
    The state has type `UrlState<T>`, which widens a boolean default to `boolean`: with
    `archived: false`, `set({ archived: true })` compiles without a cast, as in the
    example. String and number literals are already widened, and an explicit union
    (`'asc' | 'desc'`) is kept. An old `false as boolean` still works, it is just no
    longer needed.

!!! info "Difference from web: always in place"
    Every write updates the current screen with `setParams`, because pushing the same
    screen again on a native stack would open a second copy of it. That is why the
    `replace` option is accepted and ignored.

!!! warning "It writes to the route the hook runs in"
    Reads and writes target the component's route, not the focused one: a screen in a
    background tab edits its own params. In a `_layout.tsx`, they are the layout's params,
    not the child screen's.

The types `UrlState<T>`, `UrlStateValue`, `UrlStateDefaults`, `UrlStatePatch<T>`,
`UrlStateWriteOptions` and `UseUrlStateResult<T>` are exported too.

## Active menu item from the route

To light the `Sidebar` or `NavigationRail` item from `usePathname()`, use `activeNavKey`
from `/ui`. It is in [Navigation](../components/navigation.md#active-item-from-the-route-activenavkey).

## Not available on native

| Web | On native |
| --- | --- |
| `AppRouter`, `defineRoutes`, `Outlet` | Expo Router file-based routing (`src/app/`, `_layout.tsx`, `<Slot />`). |
| `Link`, `NavLink`, `useNavigate`, `useParams` | `Link`, `router`, `useLocalSearchParams` from `expo-router`. |
| Stale-chunk retry on lazy loading | Not applicable: Metro bundles the app; updates come through `expo-updates`. |

## Recap

- `RouteGuard` protects a group in `_layout.tsx`; use `'pending'` while the session loads.
- `preserveFrom` + `useReturnTo` send the user back to the previous screen, with the target
  validated against open redirects.
- `useUrlState` keeps screen state in the route params, typed by its defaults (a boolean
  widened to `boolean`, no `as boolean`) and always updated in place.
- The rest of routing is Expo Router itself.
