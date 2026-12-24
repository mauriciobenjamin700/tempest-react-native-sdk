# Access control (RBAC)

The `tempest-react-native-sdk/access` module decides **what** the user may do: a pluggable
strategy (`AccessControl`) in a provider, a hook (`useCan`) and a component (`<Can>`) that
read it, and helpers to build RBAC from roles or from the JWT itself.

```tsx
import { Can, useCan } from 'tempest-react-native-sdk/access';
```

It needs no peer dependency: plain React, with the same API as the web
`tempest-react-sdk`.

!!! warning "Access control in the app is UX, not security"
    Hiding a button doesn't stop anyone from calling the API. Real authorization lives on
    the backend; here you only avoid showing what would return `403`.

## When to use it

- Show or hide actions (delete, export) based on the role.
- Swap a whole screen for a "no access" notice.
- Ask a remote policy service, with a loading state.

## Provider — `<AccessControlProvider>`

The provider hands an `AccessControl` to the tree. Build it from the [auth](auth.md)
token so permissions follow login and logout:

```tsx title="src/providers/PermissionsProvider.tsx"
import type { ReactNode } from 'react';
import { useMemo } from 'react';
import {
  AccessControlProvider,
  createRoleAccessControl,
  permissionsFromToken,
} from 'tempest-react-native-sdk/access';

import { useAuthStore } from '@/lib/auth-store';

export function PermissionsProvider({ children }: { children: ReactNode }) {
  const token = useAuthStore((state) => state.token);
  const control = useMemo(
    () =>
      createRoleAccessControl({
        permissions: token ? permissionsFromToken(token) : [],
        roles: { admin: ['*'], editor: ['posts:*', 'comments:read'] },
      }),
    [token]
  );

  return <AccessControlProvider control={control}>{children}</AccessControlProvider>;
}
```

| Prop | Type | Description |
| --- | --- | --- |
| `control` | `AccessControl` | The strategy available to descendants. |
| `children` | `ReactNode` | The tree. |

!!! info "No provider means everything is allowed"
    Without an `AccessControlProvider`, `useCan` and `<Can>` allow everything. This keeps
    the module opt-in: adding the provider turns checks on, removing it turns them off.

!!! tip
    Memoize `control` (`useMemo`). A new object every render sends every `useCan` back to
    pending and checks again.

## `createRoleAccessControl`

Builds a simple RBAC from a static permission set.

| `RoleAccessControlConfig` option | Type | Description |
| --- | --- | --- |
| `permissions` | `string[]` | Permissions granted directly, regardless of role. |
| `roles` | `Record<string, string[]>` | Role → permissions map. |
| `role` | `string \| string[]` | Active role(s); their permissions are merged in. |

### Matching rules

A permission is `"<resource>:<action>"` (for example `"posts:create"`) or a bare
`"<action>"`.

| Granted permission | Allows |
| --- | --- |
| `"*"` | Everything. |
| `"posts:*"` | Any action on `posts`. |
| `"posts:create"` | `{ action: "create", resource: "posts" }`. |
| `"export"` | `{ action: "export" }` without `resource`. |

A denied check returns `{ can: false, reason: "missing permission" }`.

## `permissionsFromToken` — permissions from the JWT

`permissionsFromToken(token, options?)` reads the permission list from a JWT claim:

- Reads `options.claim` (default `"permissions"`).
- Without an explicit `claim` and with the default claim empty, it falls back to
  `"scopes"` and then `"scope"`.
- An array claim is used as is (strings only); a string claim is split on whitespace.
- Any decode failure returns `[]`.

!!! warning
    The signature is **not** verified (it uses `decodeJWT` from `/auth`). Use it to shape
    the UI, never to authorize.

## `useCan` and `<Can>`

```tsx
import { ActivityIndicator, Text } from 'react-native';
import { Can, useCan } from 'tempest-react-native-sdk/access';
import { Button } from 'tempest-react-native-sdk/ui';

export function DeletePostButton({ onDelete }: { onDelete: () => void }) {
  const { allowed, isLoading, reason } = useCan({ action: 'delete', resource: 'posts' });

  return (
    <Button
      label={allowed ? 'Delete' : `No permission${reason ? ` (${reason})` : ''}`}
      variant="secondary"
      disabled={isLoading || !allowed}
      onPress={onDelete}
    />
  );
}

export function FinancePanel() {
  return (
    <Can
      action="read"
      resource="finance"
      fallback={<Text>You have no access to finance.</Text>}
      pending={<ActivityIndicator />}>
      <Text>Balance: $12,400.00</Text>
    </Can>
  );
}
```

`useCan(params)` returns `UseCanResult`:

| Field | Type | Description |
| --- | --- | --- |
| `allowed` | `boolean` | Whether the action is permitted. `false` while pending (`isLoading: true`) or when the check failed; `true` without a provider. |
| `isLoading` | `boolean` | `true` until the check resolves. |
| `reason` | `string \| undefined` | Explanation, usually when denied. Carries the error message when the check throws or rejects. |

`CanParams` (taken by `useCan`, `<Can>` and `control.can`):

| Field | Type | Description |
| --- | --- | --- |
| `action` | `string` | The attempted action (`"create"`, `"read"`, `"delete"`…). |
| `resource` | `string` | Target resource (`"posts"`). Optional for global actions. |
| `params` | `Record<string, unknown>` | Extra context for the strategy. |

Behaviors worth knowing:

- Params are compared by their `JSON.stringify` form, so an inline object literal does
  not re-run the check every render.
- An answer only counts for the params and `control` that produced it. On the first
  render after the resource changes, the hook goes back to
  `{ allowed: false, isLoading: true }` — it never shows the previous resource's result.
- If the strategy rejects, **or throws synchronously** inside `can`, the result is
  `allowed: false` with the error message in `reason`; the exception never escapes the
  effect.

!!! info "Even a synchronous check goes through one pending render"
    The check runs in an effect, so the first render is always pending — even with
    `createRoleAccessControl`, which answers immediately. That is why `<Can>` has
    `pending`.

`<Can>` takes the same `CanParams` plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | Rendered when allowed. |
| `fallback` | `ReactNode` | nothing | Rendered when denied. |
| `pending` | `ReactNode` | `fallback` | Rendered while the check is in flight. |

!!! tip "Set `pending` when `fallback` says “no access”"
    Without `pending`, someone who has access sees "no access" flash until the answer
    lands. `pending={null}` renders nothing; `pending={<ActivityIndicator />}` explains
    the wait.

## Custom strategy and `useAccessControl`

`AccessControl` is just `{ can(params) }`, which may return a `boolean`, a `CanResult`
(`{ can, reason? }`) or a promise of either — handy for a policy server.
`useAccessControl()` returns the raw strategy from context, or `null` without a provider.

```tsx
import type { ReactNode } from 'react';
import {
  AccessControlProvider,
  useAccessControl,
  type AccessControl,
  type CanParams,
} from 'tempest-react-native-sdk/access';

import { api } from '@/lib/auth';

const remoteControl: AccessControl = {
  can: async ({ action, resource }: CanParams) => {
    const result = await api.get<{ allowed: boolean; reason?: string }>('/api/policy/check', {
      params: { action, resource },
    });
    return { can: result.allowed, reason: result.reason };
  },
};

export function RemotePolicy({ children }: { children: ReactNode }) {
  return <AccessControlProvider control={remoteControl}>{children}</AccessControlProvider>;
}

export async function canExport(control: AccessControl | null): Promise<boolean> {
  if (!control) return true;
  const raw = await control.can({ action: 'export', resource: 'reports' });
  return typeof raw === 'boolean' ? raw : raw.can;
}

export function useHasAccessControl(): boolean {
  return useAccessControl() !== null;
}
```

!!! warning "`null` means “allow everything”"
    Code that calls `useAccessControl()` directly must treat `null` as allowed, just like
    `useCan` does.

## Recap

- `AccessControlProvider` turns checks on; without it, everything is allowed.
- `createRoleAccessControl` resolves `"resource:action"`, `"resource:*"` and `"*"`.
- `permissionsFromToken` reads `permissions`, `scopes` or `scope` from the JWT, unverified.
- `useCan` never reuses an answer for other params; the first render is pending.
- `<Can>` with `pending` avoids a flashing "no access".
- None of this replaces backend authorization.

### See also

- [Auth](auth.md)
- [OAuth](oauth.md)
