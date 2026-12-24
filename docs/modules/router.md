# Router

O módulo `tempest-react-native-sdk/router` traz o que todo app repete em cima do **Expo
Router**: proteger telas (`RouteGuard`), voltar para onde o usuário estava depois do login
(`useReturnTo`) e guardar o estado da tela nos parâmetros da rota (`useUrlState`).

```tsx
import { RouteGuard, useReturnTo, useUrlState } from 'tempest-react-native-sdk/router';
```

O `expo-router` já é peer obrigatória do SDK, então o `/router` não pede nada além do que
você instalou em [Instalação](../installation.md).

!!! info "Diferença do web"
    O `tempest-react-sdk` embrulha o React Router (`AppRouter`, `defineRoutes`, `Link`,
    `useNavigate`...). No nativo, o roteamento por arquivos do Expo Router substitui tudo
    isso: as rotas são os arquivos de `src/app/` e a navegação é `router.push`/`Link` do
    `expo-router`. O SDK mantém só a API que não existe lá: `RouteGuard`, `useReturnTo` e
    `useUrlState`, com os mesmos nomes e props do web.

## `RouteGuard`

Guarda declarativa: renderiza os filhos quando `when` é `true`, redireciona quando é
`false` e segura (mostra `fallback`) quando é `'pending'`. O lugar natural é o
`_layout.tsx` de um grupo, em volta do `<Slot />` ou do `<Stack />`.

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
    <RouteGuard when={when} redirectTo="/login" preserveFrom fallback={<BootScreen />}>
      <Stack />
    </RouteGuard>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `when` | `RouteGuardResult` (`boolean \| 'pending'`) | — | `true` renderiza, `false` redireciona, `'pending'` mostra `fallback`. |
| `fallback` | `ReactNode` | `null` | O que aparece enquanto `when` é `'pending'`. |
| `redirectTo` | `string` | `'/'` | Para onde mandar quando `when` é `false`. |
| `replace` | `boolean` | `true` | Substitui a tela atual em vez de empilhar. |
| `preserveFrom` | `boolean` | `false` | Envia a rota bloqueada no parâmetro `from`, para o login voltar com `useReturnTo`. |
| `children` | `ReactNode` | — | O conteúdo protegido. |

!!! tip "Use o terceiro estado"
    Enquanto a sessão é lida do storage, responda `'pending'`. Com `false` nesse meio
    tempo, o usuário logado seria mandado para o login por um instante; com `true`, a tela
    protegida apareceria para quem não está logado.

!!! info "Diferença do web"
    O Expo Router não tem estado de navegação, então `preserveFrom` manda a rota bloqueada
    como parâmetro de busca: `/login?from=%2Forders%3Fpage%3D2`. O redirecionamento roda
    quando a tela ganha foco, como o `<Redirect>` do próprio Expo Router. Para proteger
    grupos inteiros, o `Stack.Protected` do Expo Router é a alternativa nativa; o
    `RouteGuard` mantém a API do web.

!!! warning "`redirectTo` é `string`"
    Por paridade com o web, `redirectTo` não é `Href`. Com `typedRoutes` ligado, o SDK
    converte por dentro, então um caminho errado não é pego pelo TypeScript. Confira o
    destino.

## `useReturnTo`

Na tela de login, diz para onde voltar depois de entrar. Lê o parâmetro `from` que o
`<RouteGuard preserveFrom>` escreveu e só o devolve se for um caminho **dentro do app**;
qualquer outra coisa (ausente, URL absoluta, `//host`, `javascript:`) vira o `fallback`.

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
    <Page title="Entrar">
      <Button
        label="Entrar"
        onPress={async () => {
          await signIn();
          router.replace(returnTo);
        }}
      />
    </Page>
  );
}
```

| Parâmetro | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `fallback` | `string` | `'/'` | Destino quando não há `from` válido. |

Retorna uma `string` que começa com uma única `/` e não tem caractere de controle nem
barra invertida, segura para passar ao `router.replace`. O tipo é `Href & string`: `string`
sem *typed routes* e as rotas do app com elas ligadas, então vai direto ao `router.replace`
sem `as Href`. É um *cast*, como o `redirectTo` do `RouteGuard`: o hook garante que o
caminho é interno, não que ele é uma das suas rotas.

!!! tip "Por que validar"
    Sem a checagem, `/login?from=https://site-malicioso.example` faria o app abrir uma URL
    de fora logo depois do login (open redirect). O hook recusa isso por você.

## `useUrlState`

Estado da tela (página, busca, filtros, ordenação) guardado nos **parâmetros da rota** e
tipado pelos defaults. Sobrevive a deep links e a voltar para a tela, e pode ser
compartilhado como link na web.

```tsx title="src/app/orders.tsx"
import { useUrlState } from 'tempest-react-native-sdk/router';
import { Button, Input, Pagination, Stack } from 'tempest-react-native-sdk/ui';

export default function OrdersScreen() {
  const { state, set, reset } = useUrlState({
    busca: '',
    pagina: 1,
    arquivados: false,
  });

  return (
    <Stack gap={3}>
      <Input
        label="Buscar"
        value={state.busca}
        onChangeText={(busca) => set({ busca, pagina: null })}
      />
      <Button
        label={state.arquivados ? 'Ocultar arquivados' : 'Mostrar arquivados'}
        variant="secondary"
        onPress={() => set({ arquivados: !state.arquivados })}
      />
      <Pagination page={state.pagina} totalPages={10} onPageChange={(pagina) => set({ pagina })} />
      <Button label="Limpar filtros" variant="ghost" onPress={() => reset()} />
    </Stack>
  );
}
```

| Retorno | Tipo | Descrição |
| --- | --- | --- |
| `state` | `UrlState<T>` | Valores lidos, com os defaults preenchidos. Estável até os parâmetros mudarem. |
| `set` | `(patch: UrlStatePatch<T>, options?) => void` | Mescla um patch. `null`, ou o valor igual ao default, remove o parâmetro. |
| `reset` | `(keys?: (keyof T)[], options?) => void` | Remove as chaves dadas (todas, sem argumento). |

Regras, iguais às do web:

- O tipo de cada valor vem do default (`string`, `number` ou `boolean`). Um valor que não
  converte (`?pagina=abc`) cai no default.
- Valor igual ao default sai da URL, para ela ficar curta.
- Parâmetros que você não declarou ficam intocados.
- Várias chamadas de `set` no mesmo tick viram **uma** atualização.

!!! tip "Default booleano sem `as boolean`"
    O estado é do tipo `UrlState<T>`, que alarga um default booleano para `boolean`: com
    `arquivados: false`, `set({ arquivados: true })` compila sem cast, como no exemplo.
    Literais de string e número já saem alargados, e uma união explícita
    (`'asc' | 'desc'`) é mantida. Um `false as boolean` antigo continua valendo, só não é
    mais necessário.

!!! info "Diferença do web: sempre no lugar"
    Toda escrita atualiza a tela atual com `setParams`, porque empilhar a mesma tela de
    novo num stack nativo abriria uma segunda cópia dela. Por isso a opção `replace` é
    aceita e ignorada.

!!! warning "Escreve na rota em que o hook roda"
    Leitura e escrita miram a rota do componente, não a que está em foco: uma tela numa
    aba de fundo edita os próprios parâmetros. Num `_layout.tsx`, são os parâmetros do
    layout, não os da tela filha.

Os tipos `UrlState<T>`, `UrlStateValue`, `UrlStateDefaults`, `UrlStatePatch<T>`,
`UrlStateWriteOptions` e `UseUrlStateResult<T>` também são exportados.

## Item ativo do menu pela rota

Para acender o item da `Sidebar` ou do `NavigationRail` a partir de `usePathname()`, use
`activeNavKey` de `/ui`. Ele está em [Navegação](../components/navigation.md#item-ativo-a-partir-da-rota-activenavkey).

## O que não existe no nativo

| Web | No nativo |
| --- | --- |
| `AppRouter`, `defineRoutes`, `Outlet` | Roteamento por arquivos do Expo Router (`src/app/`, `_layout.tsx`, `<Slot />`). |
| `Link`, `NavLink`, `useNavigate`, `useParams` | `Link`, `router`, `useLocalSearchParams` do `expo-router`. |
| Retry de chunk velho no lazy loading | Não se aplica: o Metro empacota o app; atualizações vêm pelo `expo-updates`. |

## Recapitulando

- `RouteGuard` protege um grupo no `_layout.tsx`; use `'pending'` enquanto a sessão carrega.
- `preserveFrom` + `useReturnTo` devolvem o usuário à tela de antes, com o destino
  validado contra open redirect.
- `useUrlState` guarda o estado da tela nos parâmetros da rota, tipado pelos defaults
  (booleano alargado para `boolean`, sem `as boolean`) e sempre atualizado no lugar.
- O resto do roteamento é o próprio Expo Router.
