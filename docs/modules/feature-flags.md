# Feature flags

Feature flag liga e desliga funcionalidade sem publicar build nova nem update OTA:
rollout gradual (`new-checkout` para 10% das pessoas), kill-switch (`disable-payments`
quando o gateway cai) e experimento A/B. O módulo isola o app do fornecedor com uma
interface mínima, `FeatureFlagsAdapter`, e já traz adapters para GrowthBook, LaunchDarkly
e um em memória. A API é a mesma do `tempest-react-sdk`.

```tsx
import {
  FeatureFlagsProvider,
  createInMemoryFlags,
} from 'tempest-react-native-sdk/feature-flags';
import { useFeatureFlag, useFlagValue } from 'tempest-react-native-sdk/hooks';
```

Nenhuma dependência opcional do SDK: o SDK do fornecedor (GrowthBook, LaunchDarkly) é
instalado e inicializado **pelo app**, e o adapter recebe a instância pronta.

!!! info "Diferença do web: os hooks moram em `/hooks`"
    No nativo, `useFeatureFlag` e `useFlagValue` são exportados por
    `tempest-react-native-sdk/hooks`, não por `/feature-flags`. O provider e os adapters
    ficam em `/feature-flags`.

## A interface

```tsx
import type { FeatureFlagsAdapter, FlagValue } from 'tempest-react-native-sdk/feature-flags';

/** Adapter que deixa tudo desligado: devolve sempre o default. */
export const offAdapter: FeatureFlagsAdapter = {
  isEnabled: (_key, defaultValue = false) => defaultValue,
  get: <T extends FlagValue = FlagValue>(_key: string, defaultValue?: T) => defaultValue as T,
};
```

| Membro | Tipo | Descrição |
| --- | --- | --- |
| `isEnabled` | `(key, defaultValue?: boolean) => boolean` | Leitura síncrona de um flag booleano |
| `get` | `<T extends FlagValue>(key, defaultValue?: T) => T` | Leitura de um valor `boolean \| string \| number \| null` |
| `onChange` | `(listener) => () => void` | Opcional. Avisa quando os flags mudam e devolve o unsubscribe |

Quando o adapter tem `onChange`, os hooks re-renderizam os componentes a cada aviso (por
`useSyncExternalStore`).

## Em memória: `createInMemoryFlags`

Bom para desenvolvimento, testes e como valor inicial enquanto o fornecedor carrega.
Devolve o adapter mais um `set(key, value)` que avisa os assinantes.

```tsx
import { useEffect } from 'react';

import {
  FeatureFlagsProvider,
  createInMemoryFlags,
} from 'tempest-react-native-sdk/feature-flags';
import { useFeatureFlag, useFlagValue } from 'tempest-react-native-sdk/hooks';
import { ThemedText } from 'tempest-react-native-sdk/ui';

const flags = createInMemoryFlags({ initial: { 'new-feed': false, 'max-items': 20 } });

function Feed() {
  const showNewFeed = useFeatureFlag('new-feed', false);
  const maxItems = useFlagValue<number>('max-items', 10);
  return <ThemedText>{showNewFeed ? `Feed novo (${maxItems})` : 'Feed clássico'}</ThemedText>;
}

export default function FlagsScreen() {
  useEffect(() => {
    const timer = setTimeout(() => flags.set('new-feed', true), 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <FeatureFlagsProvider adapter={flags}>
      <Feed />
    </FeatureFlagsProvider>
  );
}
```

Dois segundos depois o `set` dispara `onChange` e o `Feed` re-renderiza sozinho.

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `initial` | `Record<string, FlagValue>` | `{}` | Valores iniciais |

`isEnabled` de um flag conhecido devolve `Boolean(valor)`; de um desconhecido, o default.

## `FeatureFlagsProvider`

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `adapter` | `FeatureFlagsAdapter` | obrigatório | O backend de flags |
| `children` | `ReactNode` | obrigatório | A árvore que lê flags |

Crie o adapter **fora** do componente (ou num `useMemo`): um adapter novo a cada render
refaz a assinatura de `onChange`.

## Lendo flags: `useFeatureFlag` e `useFlagValue`

| Hook | Assinatura | Retorno |
| --- | --- | --- |
| `useFeatureFlag` | `(key: string, defaultValue = false)` | `boolean` (via `adapter.isEnabled`) |
| `useFlagValue` | `<T extends FlagValue>(key: string, defaultValue?: T)` | `T` (via `adapter.get`, sem coerção) |

!!! warning "Os hooks exigem o provider"
    Fora de um `<FeatureFlagsProvider>`, os dois lançam
    `Error('useFeatureFlag requires <FeatureFlagsProvider>')`. Diferente do
    `useTelemetry`, não há fallback silencioso: em teste, monte o provider com
    `createInMemoryFlags()`.

!!! tip "Default seguro sempre"
    Passe o default que mantém o app funcionando se o fornecedor estiver fora do ar ou
    ainda carregando: `useFeatureFlag('new-checkout', false)`,
    `useFlagValue<number>('max-items', 10)`.

## GrowthBook

O app cria e inicializa o `GrowthBook` (do pacote `@growthbook/growthbook`, com
`apiHost`, `clientKey` e atributos) e entrega a instância ao adapter:

```tsx
import type { ReactNode } from 'react';

import {
  FeatureFlagsProvider,
  createGrowthBookFeatureFlagsAdapter,
  type GrowthBookLike,
} from 'tempest-react-native-sdk/feature-flags';

export function GrowthBookFlags({
  growthbook,
  children,
}: {
  growthbook: GrowthBookLike;
  children: ReactNode;
}) {
  const adapter = createGrowthBookFeatureFlagsAdapter({ growthbook });
  return <FeatureFlagsProvider adapter={adapter}>{children}</FeatureFlagsProvider>;
}
```

| `FeatureFlagsAdapter` | GrowthBook |
| --- | --- |
| `isEnabled(key, default)` | `growthbook.isOn(key)`; o default só vale se o retorno não for booleano |
| `get(key, default)` | `growthbook.getFeatureValue(key, default)` |
| `onChange(listener)` | `growthbook.setRenderer(...)`, instalado na primeira assinatura e repassado a todos os listeners |

`GrowthBookLike` descreve só o que o adapter usa (`isOn`, `getFeatureValue`,
`setRenderer?`), então um mock de teste basta.

!!! warning "O default de `isEnabled` quase nunca vale no GrowthBook"
    `isOn` devolve `false` para uma feature desconhecida, então
    `useFeatureFlag('x', true)` lê `false` enquanto as features não carregaram. Se o
    default precisa ser `true`, leia com `useFlagValue<boolean>('x', true)`, que passa o
    default para `getFeatureValue`.

## LaunchDarkly

Funciona com o `@launchdarkly/react-native-client-sdk`, cujo `variation`/`on`/`off` tem o
mesmo formato do cliente JS.

```tsx
import type { ReactNode } from 'react';

import {
  FeatureFlagsProvider,
  createLaunchDarklyFeatureFlagsAdapter,
  type LDClientLike,
} from 'tempest-react-native-sdk/feature-flags';

export function LaunchDarklyFlags({
  client,
  children,
}: {
  client: LDClientLike;
  children: ReactNode;
}) {
  const adapter = createLaunchDarklyFeatureFlagsAdapter({ client });
  return <FeatureFlagsProvider adapter={adapter}>{children}</FeatureFlagsProvider>;
}
```

| `FeatureFlagsAdapter` | LaunchDarkly |
| --- | --- |
| `isEnabled(key, default)` | `client.variation(key, default) === true` |
| `get(key, default)` | `client.variation(key, default)` |
| `onChange(listener)` | `client.on('change', listener)`, com `client.off` no cleanup; sem `on`/`off`, não assina |

!!! warning "Memorize o adapter"
    Nos exemplos de GrowthBook e LaunchDarkly o adapter é criado a cada render, o que
    refaz a assinatura de `onChange`. Em produção, crie-o uma vez junto da instância (fora
    do componente ou com `useMemo(() => create…({ client }), [client])`).

## Adapter próprio

A interface é pequena o bastante para qualquer fornecedor (Unleash, Firebase Remote
Config, um endpoint seu):

```tsx
import type { FeatureFlagsAdapter, FlagValue } from 'tempest-react-native-sdk/feature-flags';

export function createRemoteFlags(values: Record<string, FlagValue>): FeatureFlagsAdapter {
  const listeners = new Set<() => void>();
  return {
    isEnabled: (key, defaultValue = false) =>
      key in values ? values[key] === true : defaultValue,
    get: <T extends FlagValue = FlagValue>(key: string, defaultValue?: T) =>
      (key in values ? values[key] : defaultValue) as T,
    onChange: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
```

## Recapitulando

- Programe contra `FeatureFlagsAdapter` (`isEnabled`, `get`, `onChange?`): trocar de
  fornecedor não mexe nos componentes.
- `FeatureFlagsProvider` é obrigatório; os hooks lançam sem ele.
- No nativo, `useFeatureFlag` e `useFlagValue` vêm de `tempest-react-native-sdk/hooks`.
- Os adapters de GrowthBook e LaunchDarkly recebem a instância que o app já criou.
- Sempre passe um default seguro. Para registrar quem viu qual variante, combine com a
  [telemetria](telemetry.md).
