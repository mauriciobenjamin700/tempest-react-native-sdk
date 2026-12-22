# Access control (RBAC)

O módulo `tempest-react-native-sdk/access` decide **o que** o usuário pode fazer: uma
estratégia plugável (`AccessControl`) num provider, um hook (`useCan`) e um componente
(`<Can>`) que leem essa estratégia, e helpers para montar RBAC a partir de papéis ou do
próprio JWT.

```tsx
import { Can, useCan } from 'tempest-react-native-sdk/access';
```

Não pede peer dependency: é React puro, com a mesma API do `tempest-react-sdk` web.

!!! warning "Controle de acesso no app é UX, não segurança"
    Esconder um botão não impede ninguém de chamar a API. A autorização de verdade mora
    no backend; aqui você só evita mostrar o que vai dar `403`.

## Quando usar

- Mostrar ou esconder ações (excluir, exportar) conforme o papel.
- Trocar uma tela inteira por um aviso de "sem acesso".
- Perguntar a um serviço de políticas remoto, com estado de carregamento.

## Provider — `<AccessControlProvider>`

O provider entrega um `AccessControl` à árvore. Monte-o a partir do token do
[auth](auth.md), para que as permissões acompanhem o login e o logout:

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

| Prop | Tipo | Descrição |
| --- | --- | --- |
| `control` | `AccessControl` | A estratégia disponível para os descendentes. |
| `children` | `ReactNode` | A árvore. |

!!! info "Sem provider, tudo é permitido"
    Sem `AccessControlProvider` na árvore, `useCan` e `<Can>` liberam tudo. Isso deixa o
    módulo opt-in: colocar o provider liga a checagem, tirar desliga.

!!! tip
    Memorize o `control` (`useMemo`). Um objeto novo a cada render faz todos os `useCan`
    voltarem ao estado pendente e checarem de novo.

## `createRoleAccessControl`

Monta um RBAC simples a partir de um conjunto estático de permissões.

| Opção de `RoleAccessControlConfig` | Tipo | Descrição |
| --- | --- | --- |
| `permissions` | `string[]` | Permissões concedidas diretamente, independentes de papel. |
| `roles` | `Record<string, string[]>` | Mapa papel → permissões. |
| `role` | `string \| string[]` | Papel (ou papéis) ativo; as permissões dele são somadas. |

### Regras de matching

Uma permissão é `"<recurso>:<ação>"` (por exemplo `"posts:create"`) ou só `"<ação>"`.

| Permissão concedida | Libera |
| --- | --- |
| `"*"` | Tudo. |
| `"posts:*"` | Qualquer ação em `posts`. |
| `"posts:create"` | `{ action: "create", resource: "posts" }`. |
| `"export"` | `{ action: "export" }` sem `resource`. |

Uma checagem negada devolve `{ can: false, reason: "missing permission" }`.

## `permissionsFromToken` — permissões a partir do JWT

`permissionsFromToken(token, options?)` lê a lista de permissões de um claim do JWT:

- Lê `options.claim` (padrão `"permissions"`).
- Sem `claim` explícito e com o padrão vazio, cai para `"scopes"` e depois `"scope"`.
- Claim em array é usado como está (só as strings); claim em string é quebrado por
  espaços.
- Qualquer falha de decodificação devolve `[]`.

!!! warning
    A assinatura **não** é verificada (usa `decodeJWT` de `/auth`). Serve para decidir a
    UI, nunca para autorizar.

## `useCan` e `<Can>`

```tsx
import { ActivityIndicator, Text } from 'react-native';
import { Can, useCan } from 'tempest-react-native-sdk/access';
import { Button } from 'tempest-react-native-sdk/ui';

export function DeletePostButton({ onDelete }: { onDelete: () => void }) {
  const { allowed, isLoading, reason } = useCan({ action: 'delete', resource: 'posts' });

  return (
    <Button
      label={allowed ? 'Excluir' : `Sem permissão${reason ? ` (${reason})` : ''}`}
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
      fallback={<Text>Você não tem acesso ao financeiro.</Text>}
      pending={<ActivityIndicator />}>
      <Text>Saldo: R$ 12.400,00</Text>
    </Can>
  );
}
```

`useCan(params)` devolve `UseCanResult`:

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `allowed` | `boolean` | Se a ação é permitida. `false` enquanto pendente (`isLoading: true`) ou quando a checagem falhou; `true` sem provider. |
| `isLoading` | `boolean` | `true` enquanto a checagem não resolveu. |
| `reason` | `string \| undefined` | Motivo, normalmente quando negado. Traz a mensagem do erro quando a checagem lança ou rejeita. |

`CanParams` (aceito por `useCan`, `<Can>` e `control.can`):

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `action` | `string` | Ação tentada (`"create"`, `"read"`, `"delete"`…). |
| `resource` | `string` | Recurso alvo (`"posts"`). Opcional para ações globais. |
| `params` | `Record<string, unknown>` | Contexto extra para a estratégia. |

Comportamentos que valem saber:

- Os parâmetros são comparados pelo `JSON.stringify`, então um objeto literal inline não
  reexecuta a checagem a cada render.
- Uma resposta só vale para os parâmetros e o `control` que a produziram. No primeiro
  render depois de mudar o recurso, o hook volta a `{ allowed: false, isLoading: true }`
  — nunca mostra o resultado do recurso anterior.
- Se a estratégia rejeitar, **ou lançar de forma síncrona** dentro de `can`, o resultado é
  `allowed: false` com a mensagem do erro em `reason`; a exceção nunca escapa do efeito.

!!! info "Até checagem síncrona passa por um render pendente"
    A checagem roda num efeito, então o primeiro render é sempre pendente — mesmo com
    `createRoleAccessControl`, que responde na hora. Por isso o `<Can>` tem `pending`.

`<Can>` aceita os mesmos `CanParams` e mais:

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | Renderizado quando permitido. |
| `fallback` | `ReactNode` | nada | Renderizado quando negado. |
| `pending` | `ReactNode` | `fallback` | Renderizado enquanto a checagem não resolveu. |

!!! tip "Defina `pending` quando o `fallback` diz “sem acesso”"
    Sem `pending`, quem tem acesso vê "sem acesso" piscar enquanto a resposta não chega.
    `pending={null}` não renderiza nada; `pending={<ActivityIndicator />}` explica a
    espera.

## Estratégia própria e `useAccessControl`

`AccessControl` é só `{ can(params) }`, que pode devolver `boolean`, `CanResult`
(`{ can, reason? }`) ou uma promise de qualquer um — útil para um servidor de políticas.
`useAccessControl()` devolve a estratégia crua do contexto, ou `null` sem provider.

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

!!! warning "`null` significa “libera tudo”"
    Quem usa `useAccessControl()` direto precisa tratar `null` como permitido, do mesmo
    jeito que o `useCan` faz.

## Recapitulando

- `AccessControlProvider` liga a checagem; sem ele, tudo é permitido.
- `createRoleAccessControl` resolve `"recurso:ação"`, `"recurso:*"` e `"*"`.
- `permissionsFromToken` lê `permissions`, `scopes` ou `scope` do JWT, sem verificar.
- `useCan` nunca reaproveita a resposta de outros parâmetros; o primeiro render é pendente.
- `<Can>` com `pending` evita o "sem acesso" piscando.
- Nada disso substitui a autorização do backend.

### Veja também

- [Auth](auth.md)
- [OAuth](oauth.md)
