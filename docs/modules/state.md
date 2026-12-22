# State

O módulo `tempest-react-native-sdk/store` cria **estado global tipado** com a mesma API do
Zustand: `createStore` para o store (com persistência opcional) e `createSelectors` para
ter um hook por campo.

```tsx
import { createSelectors, createStore } from 'tempest-react-native-sdk/store';
```

Não pede peer obrigatória. A persistência padrão usa o
`@react-native-async-storage/async-storage`, que você instala se ainda não tiver:

```bash
npx expo install @react-native-async-storage/async-storage
```

Sem ela (ou num Expo Go/dev build sem o módulo nativo), `"local"` cai para memória com um
`console.warn`: o app funciona, mas nada sobrevive a fechar o app.

!!! info "Diferença do web"
    O `tempest-react-sdk` embrulha o Zustand. O SDK nativo **não** depende do Zustand: o
    store é uma implementação compatível sobre `useSyncExternalStore`, com os mesmos
    `getState`/`setState`/`subscribe`/`getInitialState` e o mesmo hook
    `useStore(selector)`. Middlewares além do `persist` (`devtools`, `immer`,
    `subscribeWithSelector`) não existem.

## `createStore` — o store em memória

`createStore(initializer)` recebe o mesmo `(set, get, api) => estado` do Zustand
(`StateCreator<T>`) e devolve um hook (`UseBoundStore<T>`):

```tsx title="src/stores/cart.tsx"
import { Text, View } from 'react-native';
import { createStore } from 'tempest-react-native-sdk/store';
import { Button } from 'tempest-react-native-sdk/ui';

interface CartItem {
  id: string;
  name: string;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  add: (item: Omit<CartItem, 'quantity'>) => void;
  clear: () => void;
}

export const useCart = createStore<CartState>((set) => ({
  items: [],
  add: (item) =>
    set((state) => {
      const existing = state.items.find((entry) => entry.id === item.id);
      if (existing) {
        return {
          items: state.items.map((entry) =>
            entry.id === item.id ? { ...entry, quantity: entry.quantity + 1 } : entry
          ),
        };
      }
      return { items: [...state.items, { ...item, quantity: 1 }] };
    }),
  clear: () => set({ items: [] }),
}));

export function CartBadge() {
  const items = useCart((state) => state.items);
  const total = items.reduce((sum, item) => sum + item.quantity, 0);
  return <Text>{total} itens</Text>;
}

export function AddCoffee() {
  const add = useCart((state) => state.add);
  return (
    <View>
      <Button label="Adicionar café" onPress={() => add({ id: 'cafe', name: 'Café' })} />
    </View>
  );
}
```

- `useCart()` devolve o estado inteiro; `useCart(selector)` só a fatia, e o componente
  re-renderiza só quando ela muda (comparada com `Object.is`).
- `set(parcial)` faz merge raso; `set(parcial, true)` substitui o estado inteiro.
- `set` que devolve a mesma referência não notifica ninguém.

!!! warning "O selector precisa devolver um valor estável"
    `useCart((s) => ({ items: s.items }))` cria um objeto novo a cada leitura e
    re-renderiza a cada mudança (ou entra em loop). Selecione um campo por vez, ou use
    `createSelectors`.

## `createStore` com persistência

Passe `persist` no segundo argumento (`CreateStoreOptions<T>`). A cada mudança o store
grava `{ state, version }` (o mesmo formato do Zustand) sob `name`, e o valor gravado volta
por merge raso na hidratação.

```tsx title="src/stores/settings.ts"
import { useEffect, useState } from 'react';
import { createStore } from 'tempest-react-native-sdk/store';

interface Settings {
  theme: 'light' | 'dark' | 'system';
  fontScale: number;
  lastScreen: string;
  setTheme: (theme: Settings['theme']) => void;
}

export const useSettings = createStore<Settings>(
  (set) => ({
    theme: 'system',
    fontScale: 1,
    lastScreen: '/',
    setTheme: (theme) => set({ theme }),
  }),
  {
    persist: {
      name: 'meu-app-settings',
      storage: 'local',
      version: 2,
      partialize: (state) => ({ theme: state.theme, fontScale: state.fontScale }),
      migrate: (persisted, version) => {
        const old = persisted as { theme?: Settings['theme']; scale?: number };
        if (version < 2) return { theme: old.theme ?? 'system', fontScale: old.scale ?? 1 };
        return old as Partial<Settings>;
      },
    },
  }
);

export function useSettingsHydrated(): boolean {
  const persist = useSettings.persist;
  const [hydrated, setHydrated] = useState(persist?.hasHydrated() ?? true);
  useEffect(() => {
    if (!persist) return;
    return persist.onFinishHydration(() => setHydrated(true));
  }, [persist]);
  return hydrated;
}
```

### As opções de `persist`

| Opção de `CreateStorePersistOptions<T>` | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `name` | `string` | — | Chave no armazenamento. |
| `storage` | `"local" \| "session" \| StorageAdapter` | `"local"` | Veja a tabela abaixo. |
| `partialize` | `(state: T) => Partial<T>` | estado inteiro | O que gravar. Funções não sobrevivem ao JSON, então grave só dados. |
| `version` | `number` | `0` | Versão do formato gravado. |
| `migrate` | `(persisted: unknown, version: number) => T \| Partial<T> \| Promise<…>` | — | Chamado quando a versão gravada difere de `version`. |

| `storage` | No Android/iOS | No web |
| --- | --- | --- |
| `"local"` | AsyncStorage | `localStorage` |
| `"session"` | Memória, enquanto o runtime JS viver (celular não tem session storage) | Memória |
| `StorageAdapter` | O adapter que você passar — por exemplo `createSecureStorage()` de [`/auth`](auth.md) | idem |

Falhas de leitura ou gravação viram `console.warn` com o prefixo `[tempest/store]`; o
store continua funcionando em memória.

### Hidratação

Com `persist`, o hook ganha `useStore.persist` (`StorePersistApi`):

| Membro | Descrição |
| --- | --- |
| `hasHydrated()` | `true` depois que o valor gravado foi lido. |
| `onFinishHydration(listener)` | Chamado quando uma hidratação termina — na hora, se ela já terminou. Devolve a função de cancelar. |
| `rehydrate()` | Lê o armazenamento de novo. Chamadas enquanto uma hidratação está em andamento dividem a mesma leitura (mesma promise). |
| `clearStorage()` | Apaga a chave gravada (o estado em memória fica). |

!!! warning "O estado gravado chega depois do primeiro render"
    O armazenamento nativo é assíncrono: no primeiro render o store tem os valores
    iniciais. Espere `hasHydrated()` antes de renderizar o que depende deles, como no
    `useSettingsHydrated` acima.

O que acontece quando o app mexe no store enquanto a hidratação ainda está lendo:

- Um `setState` feito **antes** da hidratação terminar é mantido. Os campos que ele mudou
  ficam fora do merge, e os outros campos gravados entram normalmente.
- Nada é gravado até o merge rodar — gravar antes apagaria o valor guardado com o estado
  inicial antes de ele ser lido. Quando a hidratação termina e o app mudou algo no meio,
  o estado mesclado é gravado uma vez.
- `onFinishHydration` registrado **depois** que a hidratação terminou chama o listener na
  hora (e continua inscrito para um `rehydrate()` futuro). Por isso o
  `useSettingsHydrated` acima não precisa checar `hasHydrated()` antes de se inscrever.
- Dois `rehydrate()` simultâneos dividem uma hidratação só: o segundo não recomeça a
  leitura nem deixa o merge sobrescrever o que o app mudou no meio.

!!! tip
    `persist` é opcional no tipo (`useSettings.persist?`), porque só existe quando você
    configura a persistência.

## `createSelectors` — um hook por campo

`createSelectors(store)` adiciona `store.use.<campo>()` para cada chave do estado inicial.
Cada hook assina só o seu campo.

```tsx title="src/stores/counter.tsx"
import { Text } from 'react-native';
import { createSelectors, createStore } from 'tempest-react-native-sdk/store';

interface CounterState {
  count: number;
  label: string;
  increment: () => void;
}

export const useCounter = createSelectors(
  createStore<CounterState>((set) => ({
    count: 0,
    label: 'Cliques',
    increment: () => set((state) => ({ count: state.count + 1 })),
  }))
);

export function CounterLabel() {
  const count = useCounter.use.count();
  const label = useCounter.use.label();
  return <Text>{`${label}: ${count}`}</Text>;
}

export function resetCounter(): void {
  useCounter.setState({ count: 0 });
}
```

O tipo do retorno é `WithSelectors<typeof store>`. Os hooks são criados a partir das
chaves que existem no estado inicial; um campo adicionado depois com `set` não ganha
`use.<campo>`.

!!! info
    O store de sessão do `createAuthStore` (de [`/auth`](auth.md)) não é um
    `UseBoundStore` — ele tem `persist` próprio e `setState` restrito a `user`/`token` —,
    então `createSelectors` não se aplica a ele. Use `useAuthStore((s) => s.user)`.

## Lendo estado fora do React

O hook carrega a API do store (`StoreApi<T>`), então funciona em serviço, interceptor ou
handler de notificação:

```tsx
import { useCart } from '@/stores/cart';

export function cartSnapshot(): number {
  return useCart.getState().items.length;
}

const unsubscribe = useCart.subscribe((state, previous) => {
  if (state.items.length !== previous.items.length) {
    console.info('carrinho mudou', state.items.length);
  }
});

export function stopWatchingCart(): void {
  unsubscribe();
}

export function emptyCart(): void {
  useCart.getState().clear();
  useCart.setState(useCart.getInitialState(), true);
}
```

| Membro | Descrição |
| --- | --- |
| `getState()` | Estado atual. |
| `getInitialState()` | Estado devolvido pelo initializer. |
| `setState(parcial, replace?)` | Igual ao `set` do initializer. |
| `subscribe(listener)` | `listener(state, previous)` a cada mudança (`StoreListener<T>`). Devolve a função de cancelar. |

## Recapitulando

- `createStore` tem a forma do Zustand, sem depender dele.
- Selectors devolvem um valor estável; para vários campos, `createSelectors`.
- `persist` grava em AsyncStorage (ou no adapter que você passar) e hidrata depois do
  primeiro render — espere `hasHydrated()` ou `onFinishHydration` (que dispara na hora se
  já terminou). Um `setState` feito antes disso não é perdido.
- `partialize`, `version` e `migrate` controlam o formato gravado.
- `getState`/`setState`/`subscribe` funcionam fora do React.

### Veja também

- [Auth](auth.md) — `createAuthStore`
- [Preferências](../tutorial/preferences.md)
