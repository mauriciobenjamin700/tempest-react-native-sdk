# Hooks utilitários

Todo app React Native reescreve os mesmos pedaços de lógica: "espera o usuário parar de
digitar", "abre e fecha esse bottom sheet", "guarda esse valor no aparelho", "refaz a
consulta a cada 5 segundos até o pagamento cair". Cada um parece trivial, mas tem uma
armadilha: timer que não é limpo no unmount, resposta antiga que chega depois da nova,
`useEffect` que re-roda a cada render porque o callback é uma arrow inline. 🪝

O subpath `tempest-react-native-sdk/hooks` empacota esses padrões em hooks pequenos,
testados e independentes:

```tsx
import { useDebounce, useDisclosure, useToggle } from 'tempest-react-native-sdk/hooks';
```

A única peer do subpath é o próprio `expo`, que todo app Expo já tem. Dois hooks usam
peers obrigatórias do pacote, que você instalou junto com o SDK:

| Hook | Usa | Para |
| --- | --- | --- |
| `useLocalStorage` | `@react-native-async-storage/async-storage` | o storage padrão (`createExpoStorage()`) |
| `useCamera` | `expo-image-picker` | o adapter padrão de câmera e galeria |

```bash
npx expo install @react-native-async-storage/async-storage expo-image-picker
```

!!! info "Diferença do web"
    Os nomes, argumentos e retornos são os mesmos do `tempest-react-sdk`. O que muda é
    o que existe por baixo: não há DOM, `window`, `matchMedia` nem eventos globais de
    teclado no Android e no iOS. Quando um hook precisa disso, ele usa o equivalente
    nativo (`useWindowDimensions`, `AppState`, `AccessibilityInfo`) ou devolve props
    para você espalhar na view. Cada seção abaixo diz o que diverge.

!!! tip "Cada hook é uma peça isolada"
    Nenhum hook depende de provider, com duas exceções: `useFeatureFlag` /
    `useFlagValue` exigem um `FeatureFlagsProvider`, e `useDescribeApiError` lê um
    `I18nProvider` **se** houver um. O resto funciona em qualquer componente.

## Catálogo por propósito

### Estado

| Hook | O que faz |
| --- | --- |
| `useToggle(initial?)` | `[value, { toggle, setTrue, setFalse, set }]` |
| `useDisclosure(initial?)` | `[opened, { open, close, toggle }]` para modal, sheet e drawer |
| `useCounter(initial?, { min, max })` | contador com clamp |
| `useListState(initial?)` | array como estado com handlers imutáveis |
| `useMap(initial?)` / `useSet(initial?)` | `Map` e `Set` reativos |
| `useQueue({ initialValues, limit })` | fila FIFO com limite e buffer de excesso |
| `usePagination(page?, size?)` | `page` / `size` com `reset()` |
| `useDraftFilters(initial, options?)` | rascunho × aplicado para filtros de servidor |
| `useClientFilter(items, search, keys)` | filtro local que ignora caixa e acento |
| `moveItem(items, from, to)` | função pura para reordenar um array |

### Assíncrono e tempo

| Hook | O que faz |
| --- | --- |
| `useAsync(fn, deps?, { immediate })` | estado `idle / pending / success / error` de uma chamada |
| `usePoll(factory, options)` | consulta periódica sem chamadas sobrepostas |
| `useDebounce(value, delay?)` | valor que só muda depois de `delay` ms parado |
| `useThrottle(value, delay)` | valor que muda no máximo a cada `delay` ms |
| `useInterval(fn, delay)` / `useTimeout(fn, delay)` | `setInterval` / `setTimeout` declarativos |
| `useCountdown(durationMs, startedAt, options?)` | tempo restante calculado pelo relógio |
| `useTypewriter(text, speedMs)` | revela um texto letra a letra |

### Refs e performance

| Hook | O que faz |
| --- | --- |
| `useLatestRef(value)` | ref estável que sempre aponta para o valor mais recente |
| `useStableCallback(fn)` | função de identidade estável que chama o `fn` mais recente |
| `usePrevious(value)` | valor do render anterior |
| `useIsFirstRender()` | `true` só no primeiro render |
| `useDeepMemo(value)` | mantém a referência enquanto o valor for estruturalmente igual |

### Tela, aparência e ciclo de vida do app

| Hook | O que faz |
| --- | --- |
| `useWindowSize()` | `{ width, height }` em dp |
| `useBreakpoint()` / `BREAKPOINTS` | breakpoint reativo (`xs` … `2xl`) |
| `useMediaQuery(query)` | media query CSS avaliada no nativo |
| `usePrefersReducedMotion()` | ajuste "reduzir movimento" do sistema |
| `useDocumentVisibility()` | `'visible'` / `'hidden'` a partir do `AppState` |
| `useIdle(timeout?)` / `notifyUserActivity()` | usuário ocioso |
| `useLocalStorage(key, default, options?)` | estado persistido no aparelho |

### Acessibilidade, gestos e entrada

| Hook | O que faz |
| --- | --- |
| `announce()` / `useAnnounce()` / `clearAnnouncer()` | fala uma mensagem no leitor de tela |
| `useLongPress(ref, fn, options?)` | long-press com tolerância de movimento |
| `useLongPressHandlers(fn, options?)` | handlers de long-press + `wasLongPress()` |
| `usePushToTalk(options)` | segure para falar (botão no nativo, tecla no web) |
| `useSortable(options)` | arrastar para reordenar, com caminho acessível |

### Integração com outros módulos

| Hook | O que faz |
| --- | --- |
| `useFeatureFlag(key)` / `useFlagValue(key)` | lê flags do `FeatureFlagsProvider` |
| `useDescribeApiError()` | `describeApiError` traduzido pelo `I18nProvider` |
| `useEventStream(url, options)` / `useTicketEventStream(options)` | Server-Sent Events ligados ao ciclo do componente |
| `usePixCharge(initial, options)` | acompanha uma cobrança Pix até o estado final |
| `useCamera(adapter?)` / `CameraContext` | foto e galeria com permissão |
| `useTorch(active?)` | lanterna do `CameraView` |
| `useMediaDevices()` | lista dispositivos de mídia (só web) |
| `useLinkStats(connection, options?)` | vazão, resolução e RTT de uma conexão WebRTC |
| `useAIChatStream(options)` | máquina de estados do `AIChat` sobre qualquer stream |
| `useNotificationInbox(options?)` | caixa de notificações do app |

## Estado

### Liga/desliga — `useToggle`

```tsx
import { Switch, Text, View } from 'react-native';

import { useToggle } from 'tempest-react-native-sdk/hooks';

export default function NotificationsSetting() {
  const [enabled, { set, setFalse }] = useToggle(true);

  return (
    <View>
      <Text>Notificações {enabled ? 'ligadas' : 'desligadas'}</Text>
      <Switch value={enabled} onValueChange={set} />
      <Text onPress={setFalse}>Desligar tudo</Text>
    </View>
  );
}
```

O objeto de helpers é memorizado: pode ir para um filho com `React.memo` sem quebrar a
memoização.

### Abrir e fechar — `useDisclosure`

Mesma ideia, com nomes de overlay. `open`, `close` e `toggle` têm identidade estável.

```tsx
import { Modal, Pressable, Text, View } from 'react-native';

import { useDisclosure } from 'tempest-react-native-sdk/hooks';

export default function FilterButton() {
  const [opened, { open, close }] = useDisclosure();

  return (
    <View>
      <Pressable accessibilityRole="button" onPress={open}>
        <Text>Filtros</Text>
      </Pressable>
      <Modal visible={opened} onRequestClose={close} animationType="slide">
        <Pressable accessibilityRole="button" onPress={close}>
          <Text>Fechar</Text>
        </Pressable>
      </Modal>
    </View>
  );
}
```

!!! tip
    Passe `close` para `onRequestClose` do `Modal`: é ele que o botão voltar do Android
    chama.

### Contador com limites — `useCounter`

```tsx
import { Button, Text, View } from 'react-native';

import { useCounter } from 'tempest-react-native-sdk/hooks';

export default function QuantityPicker() {
  const [quantity, { increment, decrement, reset }] = useCounter(1, { min: 1, max: 10 });

  return (
    <View>
      <Button title="-" onPress={decrement} />
      <Text accessibilityLiveRegion="polite">{quantity}</Text>
      <Button title="+" onPress={increment} />
      <Button title="Limpar" onPress={reset} />
    </View>
  );
}
```

| Argumento | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `initial` | `number` | `0` | valor inicial (também passa pelo clamp) |
| `options.min` | `number` | — | limite inferior |
| `options.max` | `number` | — | limite superior |

Os handlers são `increment`, `decrement`, `set(value)` e `reset()`; todos respeitam
`min` e `max`.

### Lista como estado — `useListState`

Cada handler gera um array novo e tem identidade estável.

```tsx
import { Button, FlatList, Text, View } from 'react-native';

import { useListState } from 'tempest-react-native-sdk/hooks';

export default function ShoppingList() {
  const [items, handlers] = useListState<string>(['Arroz', 'Feijão']);

  return (
    <View style={{ flex: 1 }}>
      <Button title="Adicionar café" onPress={() => handlers.append('Café')} />
      <Button title="Subir o último" onPress={() => handlers.reorder({ from: items.length - 1, to: 0 })} />
      <FlatList
        data={items}
        keyExtractor={(item, index) => `${item}-${index}`}
        renderItem={({ item, index }) => (
          <Text onLongPress={() => handlers.remove(index)}>{item}</Text>
        )}
      />
    </View>
  );
}
```

| Handler | Assinatura |
| --- | --- |
| `append` / `prepend` | `(...items: T[]) => void` |
| `insert` | `(index: number, ...items: T[]) => void` |
| `remove` | `(...indices: number[]) => void` |
| `reorder` | `({ from, to }) => void` |
| `setItem` | `(index: number, item: T) => void` |
| `setState` | `(items: T[]) => void` |
| `apply` | `(fn: (item, index) => T) => void` |
| `clear` | `() => void` |

### `Map` e `Set` reativos — `useMap` / `useSet`

Mutar um `Map` guardado em `useState` não re-renderiza. Estes hooks trocam a referência
a cada mudança real, e uma operação sem efeito (apagar uma chave que não existe) mantém
a referência.

```tsx
import { FlatList, Text } from 'react-native';

import { useSet } from 'tempest-react-native-sdk/hooks';

const PHOTOS = ['a', 'b', 'c', 'd'];

export default function PhotoGrid() {
  const selection = useSet<string>();

  return (
    <FlatList
      data={PHOTOS}
      extraData={selection.set}
      ListHeaderComponent={<Text>{selection.size} selecionadas</Text>}
      renderItem={({ item }) => (
        <Text
          accessibilityRole="checkbox"
          accessibilityState={{ checked: selection.has(item) }}
          onPress={() => selection.toggle(item)}
        >
          {item}
        </Text>
      )}
    />
  );
}
```

| Hook | Retorno |
| --- | --- |
| `useMap<K, V>(initial?)` | `{ map, set, delete, clear, get, has, size }` |
| `useSet<T>(initial?)` | `{ set, add, delete, clear, has, toggle, size }` |

!!! tip
    Passe `selection.set` (ou `map`) em `extraData` do `FlatList`: como a referência
    muda a cada alteração, a lista sabe que precisa redesenhar as linhas.

### Fila FIFO — `useQueue`

Itens além de `limit` não são descartados: esperam num buffer interno e entram em
`queue` quando sobra espaço (depois de `cleanQueue()` ou de um `update` que encolhe a
fila). Bom para uma pilha de avisos que mostra no máximo três por vez.

```tsx
import { Button, Text, View } from 'react-native';

import { useQueue } from 'tempest-react-native-sdk/hooks';

export default function UploadQueue() {
  const { queue, add, update, cleanQueue, size } = useQueue<string>({ limit: 3 });

  return (
    <View>
      <Button title="Enfileirar" onPress={() => add(`arquivo-${Date.now()}`)} />
      <Button title="Concluir o primeiro" onPress={() => update((current) => current.slice(1))} />
      <Button title="Limpar visíveis" onPress={cleanQueue} />
      <Text>{size} visíveis</Text>
      {queue.map((name) => (
        <Text key={name}>{name}</Text>
      ))}
    </View>
  );
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `initialValues` | `T[]` | `[]` | itens iniciais |
| `limit` | `number` | `Infinity` | quantos ficam visíveis em `queue` |

### Paginação — `usePagination`

Estado de `page` e `size` para listas paginadas. `reset()` volta para a página 1 sem
mexer no tamanho.

```tsx
import { Button, Text, View } from 'react-native';

import { usePagination } from 'tempest-react-native-sdk/hooks';

export default function Pager() {
  const { page, size, setPage, setSize, reset } = usePagination(1, 20);

  return (
    <View>
      <Text>
        Página {page} · {size} por página
      </Text>
      <Button title="Próxima" onPress={() => setPage(page + 1)} />
      <Button title="50 por página" onPress={() => setSize(50)} />
      <Button title="Início" onPress={reset} />
    </View>
  );
}
```

| Argumento | Tipo | Padrão |
| --- | --- | --- |
| `initialPage` | `number` | `1` |
| `initialSize` | `number` | `50` |

### Rascunho × aplicado — `useDraftFilters`

Num filtro de servidor, os controles editam um **rascunho** à vontade e a consulta só vê
o valor quando o usuário aplica. `applied` mantém a referência enquanto nada novo é
aplicado, então pode ir direto na chave da query.

```tsx
import { Button, Modal, Text, TextInput, View } from 'react-native';

import { useDisclosure, useDraftFilters } from 'tempest-react-native-sdk/hooks';

interface OrderFilters {
  search: string;
  status: 'all' | 'open' | 'closed';
}

export default function OrderFilterSheet() {
  const [opened, { open, close }] = useDisclosure();
  const filters = useDraftFilters<OrderFilters>(
    { search: '', status: 'all' },
    { onApply: (applied) => console.log('nova consulta com', applied) }
  );

  return (
    <View>
      <Text>Aplicado: {JSON.stringify(filters.applied)}</Text>
      <Button
        title="Filtros"
        onPress={() => {
          filters.discard();
          open();
        }}
      />
      <Modal visible={opened} onRequestClose={close}>
        <TextInput
          value={filters.draft.search}
          onChangeText={(search) => filters.set({ search })}
          placeholder="Buscar pedido"
        />
        <Button title="Só abertos" onPress={() => filters.set({ status: 'open' })} />
        <Button
          title="Aplicar"
          disabled={!filters.isDirty}
          onPress={() => {
            filters.apply();
            close();
          }}
        />
        <Button title="Limpar" onPress={filters.clear} />
      </Modal>
    </View>
  );
}
```

| Campo | Descrição |
| --- | --- |
| `draft` | o que os controles editam; muda a cada tecla |
| `applied` | o que a consulta lê; muda só em `apply()` / `clear()` |
| `isDirty` | se o rascunho difere do aplicado |
| `set(patch)` | edita o rascunho (objeto parcial ou função); nunca aplica |
| `apply(patch?)` | publica o rascunho; com `patch`, mescla e publica numa chamada só |
| `clear()` | volta rascunho **e** aplicado ao valor inicial |
| `discard()` | descarta o rascunho sem publicar (`onApply` não roda) |

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `onApply` | `(applied: T) => void` | — | roda em todo `apply()` e `clear()`; lugar de zerar a página |
| `isEqual` | `(a: T, b: T) => boolean` | igualdade estrutural | define `isDirty` e a estabilidade de `applied` |

!!! warning
    Como no `useState`, `initial` só é lido no primeiro render. Trocar o objeto
    depois não muda o valor de `clear()`.

### Filtro local — `useClientFilter`

Filtra uma lista que já está na memória. Com uma lista de chaves, ignora caixa e acento
("joao" encontra "João"). Com busca vazia, devolve o próprio `items`, preservando a
referência para o `FlatList`.

```tsx
import { useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';

import { useClientFilter, useDebounce } from 'tempest-react-native-sdk/hooks';

interface Contact extends Record<string, unknown> {
  id: string;
  name: string;
  city: string;
}

const CONTACTS: Contact[] = [
  { id: '1', name: 'João Silva', city: 'São Paulo' },
  { id: '2', name: 'Ana Souza', city: 'Recife' },
];

export default function ContactSearch() {
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 200);
  const visible = useClientFilter(CONTACTS, debounced, ['name', 'city']);

  return (
    <View style={{ flex: 1 }}>
      <TextInput value={search} onChangeText={setSearch} placeholder="Buscar" />
      <FlatList
        data={visible}
        keyExtractor={(contact) => contact.id}
        renderItem={({ item }) => <Text>{item.name}</Text>}
      />
    </View>
  );
}
```

O terceiro argumento também aceita um predicado `(item, search) => boolean`; o `search`
chega aparado e em minúsculas.

!!! warning
    Declare o array de chaves fora do componente (ou com `useMemo`). Ele entra nas
    dependências do `useMemo` interno: um array literal novo a cada render refaz o
    filtro sempre.

### Reordenar um array — `moveItem`

Função pura, sem hook: move `from` para `to` e devolve um array novo. Se nada mudar ou
um índice estiver fora do intervalo, devolve o próprio array. É o par natural do
`onReorder` do [`useSortable`](#arrastar-para-reordenar-usesortable).

```tsx
import { moveItem } from 'tempest-react-native-sdk/hooks';

export const reordered = moveItem(['a', 'b', 'c'], 0, 2);
```

## Assíncrono e tempo

### Uma chamada assíncrona — `useAsync`

Rastreia o estado de uma função assíncrona. Resultados velhos são descartados: uma
chamada antiga que termina depois de uma nova, ou que termina depois de `reset()` ou do
unmount, não toca no estado.

```tsx
import { ActivityIndicator, Button, Text, View } from 'react-native';

import { useAsync } from 'tempest-react-native-sdk/hooks';

async function fetchQuote(): Promise<string> {
  const response = await fetch('https://api.example.com/quote');
  return response.text();
}

export default function Quote() {
  const quote = useAsync(fetchQuote, [], { immediate: true });

  if (quote.isPending) return <ActivityIndicator />;
  if (quote.isError) return <Button title="Tentar de novo" onPress={() => void quote.run()} />;

  return (
    <View>
      <Text>{quote.data}</Text>
      <Button title="Outra" onPress={() => void quote.run()} />
    </View>
  );
}
```

| Argumento | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `asyncFn` | `() => Promise<T>` | — | a função; sempre a closure mais recente |
| `deps` | `readonly unknown[]` | `[]` | re-executa quando mudam (só com `immediate`) |
| `options.immediate` | `boolean` | `false` | roda no mount e quando `deps` mudam |

Retorna `{ status, data, error, isPending, isSuccess, isError, run, reset }`. `run()`
resolve com o dado ou **rejeita** com o erro; com `immediate` a rejeição é capturada no
estado e não vira "unhandled rejection".

!!! tip
    Para dado de servidor com cache, prefira [`useQuery`](./query.md). `useAsync` é a
    primitiva mínima para uma chamada avulsa.

### Consulta periódica — `usePoll`

Chama `factory` a cada `interval` ms, nunca com duas chamadas em voo ao mesmo tempo (o
próximo ciclo só é agendado quando o anterior termina).

```tsx
import { Button, Text, View } from 'react-native';

import { usePoll } from 'tempest-react-native-sdk/hooks';

interface Job {
  id: string;
  state: 'queued' | 'running' | 'done';
}

async function fetchJob(): Promise<Job> {
  const response = await fetch('https://api.example.com/jobs/42');
  return (await response.json()) as Job;
}

export default function JobStatus() {
  const { data, error, loading, stop, start } = usePoll(fetchJob, {
    interval: 3000,
    stopWhen: (job) => job.state === 'done',
  });

  return (
    <View>
      <Text>{loading ? 'Consultando…' : (data?.state ?? '—')}</Text>
      {error ? <Text>Falhou; tentando de novo.</Text> : null}
      <Button title="Pausar" onPress={stop} />
      <Button title="Retomar" onPress={start} />
    </View>
  );
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `interval` | `number` | — | intervalo em ms; mudar reinicia o laço |
| `disabled` | `boolean` | `false` | pausa o laço |
| `stopWhen` | `(data: T) => boolean` | — | encerra quando devolve `true` |
| `onError` | `(error: unknown) => void` | — | chamado a cada falha; o laço continua |

Retorna `{ data, error, loading, stop, start }`. `loading` é `true` só até a primeira
resposta.

!!! warning "Segundo plano"
    Timers só rodam enquanto o sistema deixa o JS rodar. No iOS o app suspenso para de
    consultar sem aviso. Para pausar de forma explícita, ligue `disabled` ao
    [`useDocumentVisibility`](#app-visivel-usedocumentvisibility).

### Debounce e throttle — `useDebounce` / `useThrottle`

`useDebounce` devolve o valor só depois de `delay` ms sem mudanças (padrão `300`).
`useThrottle` emite na borda de entrada e de novo com o último valor quando o intervalo
passa: serve para offsets de scroll e valores de gesto.

```tsx
import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import { useDebounce, useThrottle } from 'tempest-react-native-sdk/hooks';

export default function SearchAndScroll() {
  const [text, setText] = useState('');
  const query = useDebounce(text, 400);
  const [offset, setOffset] = useState(0);
  const throttledOffset = useThrottle(offset, 100);

  return (
    <View style={{ flex: 1 }}>
      <TextInput value={text} onChangeText={setText} placeholder="Buscar" />
      <Text>Buscando por: {query}</Text>
      <Text>Scroll: {Math.round(throttledOffset)}</Text>
      <ScrollView
        scrollEventThrottle={16}
        onScroll={(event) => setOffset(event.nativeEvent.contentOffset.y)}
      >
        <View style={{ height: 2000 }} />
      </ScrollView>
    </View>
  );
}
```

| Hook | `delay` padrão |
| --- | --- |
| `useDebounce(value, delay?)` | `300` |
| `useThrottle(value, delay)` | obrigatório |

### Timers declarativos — `useInterval` / `useTimeout`

Passe `null` como `delay` para pausar/desligar. O callback é lido por ref: uma arrow
inline não reinicia o timer a cada render.

```tsx
import { useState } from 'react';
import { Button, Text, View } from 'react-native';

import { useInterval, useTimeout, useToggle } from 'tempest-react-native-sdk/hooks';

export default function Stopwatch() {
  const [seconds, setSeconds] = useState(0);
  const [running, { toggle }] = useToggle(false);
  const [hintVisible, { setFalse: hideHint }] = useToggle(true);

  useInterval(() => setSeconds((current) => current + 1), running ? 1000 : null);
  useTimeout(hideHint, 5000);

  return (
    <View>
      {hintVisible ? <Text>Toque em iniciar</Text> : null}
      <Text>{seconds}s</Text>
      <Button title={running ? 'Pausar' : 'Iniciar'} onPress={toggle} />
    </View>
  );
}
```

`useTimeout` reinicia quando `delay` muda.

### Contagem regressiva — `useCountdown`

Calcula o tempo restante a partir de `Date.now()` a cada tick. Por isso uma thread JS
lenta, o app ir para segundo plano ou um timer que atrasa não fazem a contagem
divergir do relógio, e um remount continua de onde estava em vez de recomeçar. Para em
zero.

```tsx
import { useState } from 'react';
import { Button, Text, View } from 'react-native';

import { useCountdown } from 'tempest-react-native-sdk/hooks';

export default function ResendCode() {
  const [sentAt, setSentAt] = useState(() => Date.now());
  const remaining = useCountdown(60_000, sentAt);

  return (
    <View>
      <Button
        title={remaining > 0 ? `Reenviar em ${Math.ceil(remaining / 1000)}s` : 'Reenviar código'}
        disabled={remaining > 0}
        onPress={() => setSentAt(Date.now())}
      />
      <Text>{remaining} ms</Text>
    </View>
  );
}
```

| Argumento | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `durationMs` | `number` | — | tamanho da janela |
| `startedAt` | `number` | — | epoch ms em que a janela abriu |
| `options.tickMs` | `number` | `1000` | frequência do recálculo; ~50 para uma barra de progresso |

### Texto letra a letra — `useTypewriter`

Mudar `text` recomeça a revelação, sem piscar o texto inteiro por um frame. Um
`speedMs` de `0` ou menos mostra tudo na hora: é assim que se respeita o "reduzir
movimento".

```tsx
import { Pressable, Text } from 'react-native';

import { usePrefersReducedMotion, useTypewriter } from 'tempest-react-native-sdk/hooks';

export default function Greeting() {
  const reduced = usePrefersReducedMotion();
  const { displayedText, isComplete, skip } = useTypewriter(
    'Olá! Vamos configurar seu app.',
    reduced ? 0 : 40
  );

  return (
    <Pressable onPress={skip} accessibilityLabel="Olá! Vamos configurar seu app.">
      <Text>{displayedText}</Text>
      {isComplete ? null : <Text>Toque para pular</Text>}
    </Pressable>
  );
}
```

!!! tip "Acessibilidade"
    Ofereça sempre `skip` e dê ao contêiner o texto completo em `accessibilityLabel`,
    para o leitor de tela não ler um prefixo cortado.

## Refs e performance

### Valor fresco sem recriar nada — `useLatestRef`

Uma ref estável cujo `current` é sempre o valor do último render. É a saída para ler
estado atual dentro de algo que não deve ser recriado: um intervalo, uma assinatura, um
listener registrado uma vez no mount. A atribuição acontece durante o render de
propósito, para não abrir uma janela em que um efeito lê o valor antigo.

```tsx
import { useEffect, useState } from 'react';
import { AppState, Text, TextInput, View } from 'react-native';

import { useLatestRef } from 'tempest-react-native-sdk/hooks';

export default function DraftAutosave() {
  const [draft, setDraft] = useState('');
  const draftRef = useLatestRef(draft);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') console.log('salvando', draftRef.current);
    });
    return () => subscription.remove();
  }, [draftRef]);

  return (
    <View>
      <TextInput value={draft} onChangeText={setDraft} />
      <Text>{draft.length} caracteres</Text>
    </View>
  );
}
```

### Callback estável — `useStableCallback`

Devolve uma função de identidade fixa que sempre chama o callback mais recente. Use para
passar um handler inline a um filho memorizado sem re-renderizá-lo.

```tsx
import { memo, useState } from 'react';
import { Button, Text, View } from 'react-native';

import { useStableCallback } from 'tempest-react-native-sdk/hooks';

const SaveButton = memo(function SaveButton({ onSave }: { onSave: () => void }) {
  return <Button title="Salvar" onPress={onSave} />;
});

export default function Editor() {
  const [title, setTitle] = useState('Rascunho');
  const save = useStableCallback(() => console.log('salvando', title));

  return (
    <View>
      <Text onPress={() => setTitle(`${title}!`)}>{title}</Text>
      <SaveButton onSave={save} />
    </View>
  );
}
```

### Valor anterior, primeiro render e memo profundo

| Hook | Retorno |
| --- | --- |
| `usePrevious(value)` | o valor do commit anterior, `undefined` no primeiro |
| `useIsFirstRender()` | `true` no primeiro render, `false` depois |
| `useDeepMemo(value)` | a referência anterior enquanto o valor for estruturalmente igual |

```tsx
import { useEffect } from 'react';
import { Text } from 'react-native';

import { useDeepMemo, useIsFirstRender, usePrevious } from 'tempest-react-native-sdk/hooks';

export default function Score({ score, tags }: { score: number; tags: string[] }) {
  const previous = usePrevious(score);
  const isFirst = useIsFirstRender();
  const stableTags = useDeepMemo(tags);

  useEffect(() => {
    console.log('tags mudaram de verdade', stableTags);
  }, [stableTags]);

  const trend = previous === undefined ? '' : score > previous ? '▲' : '▼';
  return (
    <Text>
      {score} {isFirst ? '' : trend}
    </Text>
  );
}
```

!!! info
    Sob o `StrictMode`, o segundo render de desenvolvimento já vê `false` em
    `useIsFirstRender`: trate o resultado como "primeiro render confirmado", não como
    contador. `useDeepMemo` compara `Set`, `Map`, `Date`, `RegExp` e buffers binários
    pelo conteúdo.

## Tela, aparência e ciclo de vida do app

### Tamanho da janela — `useWindowSize`

`{ width, height }` em dp, a partir do `useWindowDimensions`. Acompanha rotação,
split-screen, dobráveis e o redimensionamento do navegador no web.

```tsx
import { Text } from 'react-native';

import { useWindowSize } from 'tempest-react-native-sdk/hooks';

export default function SizeBadge() {
  const { width, height } = useWindowSize();
  return <Text>{`${Math.round(width)} × ${Math.round(height)} dp`}</Text>;
}
```

!!! info "Diferença do web"
    Não há fase `{ 0, 0 }` de SSR: o primeiro render já tem o tamanho real.

### Breakpoints — `useBreakpoint` / `BREAKPOINTS`

Mesmas chaves e limites do web SDK, medidos em dp em vez de px CSS. Um celular é
`isMobile`, um tablet em retrato `isTablet` e um tablet grande deitado (ou o navegador
no desktop) `isDesktop`.

```tsx
import { View } from 'react-native';

import { BREAKPOINTS, useBreakpoint } from 'tempest-react-native-sdk/hooks';

export default function ResponsiveGrid({ children }: { children: React.ReactNode }) {
  const { isMobile, above, width } = useBreakpoint();
  const columns = isMobile ? 1 : above('xl') ? 4 : 2;

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', maxWidth: Math.min(width, BREAKPOINTS['2xl']) }}>
      <View style={{ width: `${100 / columns}%` }}>{children}</View>
    </View>
  );
}
```

| Chave | `xs` | `sm` | `md` | `lg` | `xl` | `2xl` |
| --- | --- | --- | --- | --- | --- | --- |
| largura mínima (dp) | 480 | 640 | 768 | 1024 | 1280 | 1536 |

| Campo | Descrição |
| --- | --- |
| `current` | maior breakpoint atingido (`xs` abaixo de 640) |
| `width` | largura em dp |
| `above(bp)` / `below(bp)` | `width >= bp` / `width < bp` |
| `isMobile` | abaixo de `md` |
| `isTablet` | de `md` até antes de `lg` |
| `isDesktop` | `lg` ou mais |

### Media query — `useMediaQuery`

No web (react-native-web) a query vai para `window.matchMedia`, como no web SDK. No
Android e no iOS não existe motor CSS: a query é avaliada contra o tamanho da janela, o
esquema de cor e o ajuste de movimento reduzido.

```tsx
import { Text } from 'react-native';

import { useMediaQuery } from 'tempest-react-native-sdk/hooks';

export default function LayoutHint() {
  const isLandscape = useMediaQuery('(orientation: landscape)');
  const isWideDark = useMediaQuery('(min-width: 768px) and (prefers-color-scheme: dark)');

  return <Text>{isLandscape ? 'Deitado' : 'Em pé'} {isWideDark ? '· largo e escuro' : ''}</Text>;
}
```

| Recurso suportado no nativo | Observação |
| --- | --- |
| `min-width`, `max-width`, `min-height`, `max-height` | o número é lido em dp |
| `orientation` | `portrait` / `landscape` |
| `prefers-color-scheme` | sem esquema definido conta como `light` |
| `prefers-reduced-motion` | `reduce` / `no-preference` |
| `and`, `,` (ou), `not` no início, `screen` / `all` | combinadores |

!!! warning
    Qualquer outro recurso (`hover`, `pointer`, resolução) dá `false` no nativo. A
    unidade também é ignorada: `48em` vira `48` dp. Para breakpoints prefira
    `useBreakpoint`.

### Movimento reduzido — `usePrefersReducedMotion`

Lê o ajuste "reduzir movimento" do iOS/Android (ou `prefers-reduced-motion` no web) via
`AccessibilityInfo`, e acompanha mudanças.

```tsx
import { useEffect, useRef } from 'react';
import { Animated } from 'react-native';

import { usePrefersReducedMotion } from 'tempest-react-native-sdk/hooks';

export default function FadeIn({ children }: { children: React.ReactNode }) {
  const reduced = usePrefersReducedMotion();
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, { toValue: 1, duration: reduced ? 0 : 300, useNativeDriver: true }).start();
  }, [opacity, reduced]);

  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}
```

!!! info
    A consulta ao sistema é assíncrona: o **primeiro** uso no app começa em `false`
    (uma animação pode rodar um frame). Os próximos começam do último valor visto.

### App visível — `useDocumentVisibility`

O equivalente nativo de `document.visibilityState`, a partir do `AppState`:
`background` vira `'hidden'`; `active` e o `inactive` transitório do iOS (seletor de
apps, Central de Controle, banner de chamada) viram `'visible'`, porque a UI ainda está
na tela.

```tsx
import { Text } from 'react-native';

import { useDocumentVisibility, usePoll } from 'tempest-react-native-sdk/hooks';

async function fetchUnread(): Promise<number> {
  const response = await fetch('https://api.example.com/unread');
  return Number(await response.text());
}

export default function UnreadBadge() {
  const visibility = useDocumentVisibility();
  const { data } = usePoll(fetchUnread, { interval: 10_000, disabled: visibility === 'hidden' });

  return <Text>{data ?? 0}</Text>;
}
```

### Usuário ocioso — `useIdle` / `notifyUserActivity`

`true` depois de `timeout` ms sem atividade (padrão `60000`), `false` de novo na próxima
atividade. No web, atividade é o mesmo conjunto de eventos de `window` do web SDK. No
Android e no iOS **não existe evento global de toque**, então a atividade vem de
`notifyUserActivity()`, da abertura do teclado e da volta do app ao primeiro plano.

```tsx
import { Text, View } from 'react-native';

import { notifyUserActivity, useIdle } from 'tempest-react-native-sdk/hooks';

export default function KioskScreen() {
  const idle = useIdle(30_000);

  return (
    <View style={{ flex: 1 }} onTouchStart={notifyUserActivity}>
      <Text>{idle ? 'Toque para continuar' : 'Bem-vindo'}</Text>
    </View>
  );
}
```

!!! warning "Diferença do web"
    Sem o `onTouchStart={notifyUserActivity}` na view raiz, o hook no nativo só "acorda"
    com teclado ou volta do segundo plano. `onTouchStart` num pai dispara para toques em
    qualquer descendente sem roubar o responder.

### Estado persistido — `useLocalStorage`

Equivalente nativo do `useLocalStorage` do web SDK: mesmos argumentos e mesmos três
primeiros itens da tupla. Como o storage nativo é assíncrono, o primeiro render devolve
`defaultValue` e o valor salvo chega depois da leitura. O quarto item, `hydrated`, diz
quando isso aconteceu.

```tsx
import { ActivityIndicator, Button, Text, View } from 'react-native';

import { useLocalStorage } from 'tempest-react-native-sdk/hooks';

export default function OnboardingGate() {
  const [seen, setSeen, forget, hydrated] = useLocalStorage('onboarding-seen', false);

  if (!hydrated) return <ActivityIndicator />;

  return (
    <View>
      <Text>{seen ? 'Bem-vindo de volta' : 'Primeira vez aqui?'}</Text>
      <Button title="Entendi" onPress={() => setSeen(true)} />
      <Button title="Rever introdução" onPress={forget} />
    </View>
  );
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `serialize` | `(value: T) => string` | `JSON.stringify` | como gravar |
| `deserialize` | `(raw: string) => T` | `JSON.parse` | como ler |
| `storage` | `StorageAdapter` | um `createExpoStorage()` compartilhado (AsyncStorage) | onde gravar |

Retorna `[value, setValue, remove, hydrated]`. `setValue` aceita valor ou função;
`remove` apaga a chave e volta ao `defaultValue`.

!!! tip
    - Um `setValue` feito antes da hidratação vence o valor salvo.
    - Todas as instâncias com o mesmo adapter e a mesma chave ficam sincronizadas no
      app (o equivalente ao evento `storage` entre abas).
    - Falha de gravação ou valor que não desserializa é engolida, como no web: o app
      segue sem persistência. Para segredo (token), use `createSecureStorage` de
      [`/auth`](./auth.md) como `storage`.

    Para preferências de tema e perfil, o SDK já tem `useUserPreferences`; veja
    [Preferências e storage](../tutorial/preferences.md).

## Acessibilidade

### Falar com o leitor de tela — `announce` / `useAnnounce` / `clearAnnouncer`

Para mensagens transitórias que quem usa leitor de tela não vê: um filtro reduziu a
lista, uma linha foi salva, um upload falhou. Não use para conteúdo que já está na tela
com um papel de acessibilidade.

```tsx
import { Button } from 'react-native';

import { announce, useAnnounce } from 'tempest-react-native-sdk/hooks';

export function reportSyncFailure(): void {
  announce('Falha ao sincronizar', 'assertive');
}

export default function SaveRow() {
  const say = useAnnounce();
  return <Button title="Salvar" onPress={() => say('Linha salva')} />;
}
```

| Plataforma | Como fala |
| --- | --- |
| Android / iOS | `AccessibilityInfo.announceForAccessibilityWithOptions`: `'polite'` entra na fila com prioridade baixa, `'assertive'` interrompe com prioridade alta (o iOS respeita as duas; o TalkBack anuncia na hora em ambos os casos) |
| Web | o mesmo par de live regions do DOM do web SDK, porque o `announceForAccessibility` do react-native-web não faz nada |

Mensagem vazia é ignorada. `clearAnnouncer()` remove as live regions do web (teardown de
testes) e não faz nada no nativo.

!!! warning
    Nunca envolva texto em streaming (resposta de IA chegando token a token). Anuncie
    as bordas: "Gerando resposta…" e "Resposta pronta".

## Gestos e entrada

### Long-press com ref — `useLongPress`

Chama `fn` depois de `delay` ms segurando, cancelado se o dedo andar mais que
`moveThreshold` dp ou soltar antes.

```tsx
import { useRef, type ComponentRef } from 'react';
import { Text, View } from 'react-native';

import { useLongPress } from 'tempest-react-native-sdk/hooks';

export default function MessageBubble() {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const touchProps = useLongPress(ref, () => console.log('abrir menu'), { delay: 400 });

  return (
    <View ref={ref} {...touchProps}>
      <Text>Segure para ver opções</Text>
    </View>
  );
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `delay` | `number` | `500` | tempo segurando, em ms |
| `moveThreshold` | `number` | `10` | movimento (dp) que cancela |

!!! info "Diferença do web"
    Uma ref de view nativa não aceita listeners, então no Android e no iOS **espalhe as
    props devolvidas** na mesma view. No web o hook também escuta eventos de ponteiro em
    `ref.current`; os dois caminhos compartilham um timer. Para um `Pressable` simples,
    `onLongPress` + `delayLongPress` do próprio `Pressable` é o caminho idiomático.

### Long-press com handlers — `useLongPressHandlers`

Devolve handlers prontos para espalhar e `wasLongPress()`, para o `onPress` que vem
depois de segurar não disparar também.

```tsx
import { Pressable, Text } from 'react-native';

import { useLongPressHandlers } from 'tempest-react-native-sdk/hooks';

export default function FileRow({ name }: { name: string }) {
  const { wasLongPress, ...handlers } = useLongPressHandlers(() => console.log('selecionar', name), {
    delayMs: 600,
  });

  return (
    <Pressable
      {...handlers}
      onPress={() => {
        if (wasLongPress()) return;
        console.log('abrir', name);
      }}
    >
      <Text>{name}</Text>
    </Pressable>
  );
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `delayMs` | `number` | `500` | tempo segurando antes de `onLongPress` |
| `disabled` | `boolean` | `false` | todo handler vira no-op |

Os handlers de toque (`onTouchStart`, `onTouchMove`, `onTouchEnd`, `onTouchCancel`)
funcionam em todas as plataformas; os de mouse e `onContextMenu` só disparam no web.
`onTouchMove` tolera 10 dp de tremida do dedo, e `onTouchCancel` (só no nativo) cobre o
caso em que um `ScrollView` pai assume o toque.

### Segure para falar — `usePushToTalk`

No web é o atalho de teclado do web SDK (`keydown`/`keyup` no `code`, auto-repeat
ignorado, campos de texto respeitados, `blur` solta). Android e iOS não têm eventos
globais de teclado, então o hook **devolve handlers de press** para um botão de falar,
que funcionam também no web.

```tsx
import { Pressable, Text } from 'react-native';

import {
  DEFAULT_PUSH_TO_TALK_KEY,
  pushToTalkKeyLabel,
  usePushToTalk,
} from 'tempest-react-native-sdk/hooks';

export default function TalkButton({ muted }: { muted: boolean }) {
  const pressHandlers = usePushToTalk({
    onDown: () => console.log('microfone aberto'),
    onUp: () => console.log('microfone fechado'),
    enabled: !muted,
  });

  return (
    <Pressable accessibilityRole="button" {...pressHandlers}>
      <Text>Segure para falar ({pushToTalkKeyLabel(DEFAULT_PUSH_TO_TALK_KEY)} no teclado)</Text>
    </Pressable>
  );
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `code` | `string` | `'Space'` (`DEFAULT_PUSH_TO_TALK_KEY`) | `KeyboardEvent.code` no web |
| `onDown` | `() => void` | — | uma vez ao pressionar |
| `onUp` | `() => void` | — | ao soltar, ao ir para segundo plano, ao desligar ou no unmount |
| `enabled` | `boolean` | `true` | desligar solta antes |

`PUSH_TO_TALK_KEYS` lista as teclas que vale oferecer numa tela de ajustes (`{ code,
label }`), e `pushToTalkKeyLabel(code)` devolve o rótulo de um código.

!!! info "Diferença do web"
    O retorno (`{ onPressIn, onPressOut }`) é um acréscimo: no web SDK o hook devolve
    `void`. O app ir para segundo plano é o equivalente nativo do `blur` e também solta.

### Arrastar para reordenar — `useSortable`

Porta nativa do `useSortable` do web, com um caminho de acessibilidade de mesmo peso. O
hook nunca muda seus dados: `onReorder` dispara uma vez por movimento confirmado, e você
aplica com `moveItem`.

```tsx
import { useState } from 'react';
import { Text, View } from 'react-native';

import { moveItem, useSortable } from 'tempest-react-native-sdk/hooks';

export default function PriorityList() {
  const [tasks, setTasks] = useState(['Responder e-mails', 'Revisar PR', 'Almoçar']);
  const sortable = useSortable({
    itemCount: tasks.length,
    onReorder: ({ from, to }) => setTasks((current) => moveItem(current, from, to)),
    roleDescription: 'Item reordenável',
  });

  return (
    <View {...sortable.getListProps()}>
      {tasks.map((task, index) => (
        <View
          key={task}
          style={{ padding: 16, opacity: sortable.activeIndex === index ? 0.5 : 1 }}
          {...sortable.getItemProps(index)}
        >
          <Text>{task}</Text>
        </View>
      ))}
    </View>
  );
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `itemCount` | `number` | — | total de itens (somando grupos); mudar cancela um arraste |
| `onReorder` | `(target: SortableDropTarget) => void` | — | `{ from, to, fromGroup?, toGroup? }` |
| `disabled` | `boolean` | `false` | bloqueia toda interação |
| `roleDescription` | `string` | `'Sortable item'` | dica lida pelo leitor de tela em cada item |

Retorna `activeIndex`, `overIndex`, `activeGroup`, `overGroup`, `getItemProps(index,
group?)`, `getEmptyGroupProps(group)`, `getListProps()`, `cancel()` e `setContainer`
(no-op mantido por paridade).

!!! info "Diferença do web"
    - O sistema de responders substitui os eventos de ponteiro. O hit-test usa o
      `onLayout` de cada item, relativo ao pai: os itens precisam ser filhos de **um**
      contêiner. Dentro de um `ScrollView`, tocar num item arrasta em vez de rolar.
    - O caminho de teclado vira ações de acessibilidade: cada item é `adjustable`;
      `activate` pega/solta, `increment`/`decrement` (VoiceOver: deslizar para
      cima/baixo) movem, `escape` cancela.
    - Espalhe `getItemProps` **por último** (ou mescle o `ref`): o `ref` remove o frame
      do item quando ele desmonta.

!!! warning
    O padrão de `roleDescription` está em inglês. Num app em português, passe o texto.

## Integração com outros módulos

### Feature flags — `useFeatureFlag` / `useFlagValue`

Leem uma flag do `FeatureFlagsProvider` mais próximo e re-renderizam quando o adapter
avisa uma mudança. Sem provider, **lançam** `Error`.

```tsx
import { Text } from 'react-native';

import { FeatureFlagsProvider, createInMemoryFlags } from 'tempest-react-native-sdk/feature-flags';
import { useFeatureFlag, useFlagValue } from 'tempest-react-native-sdk/hooks';

const flags = createInMemoryFlags({ initial: { 'new-feed': true, 'checkout-variant': 'b' } });

function Feed() {
  const showNewFeed = useFeatureFlag('new-feed');
  const variant = useFlagValue<string>('checkout-variant', 'a');
  return <Text>{showNewFeed ? `Feed novo (${variant})` : 'Feed antigo'}</Text>;
}

export default function App() {
  return (
    <FeatureFlagsProvider adapter={flags}>
      <Feed />
    </FeatureFlagsProvider>
  );
}
```

| Hook | `defaultValue` | Retorno |
| --- | --- | --- |
| `useFeatureFlag(key, defaultValue?)` | `false` | `boolean` |
| `useFlagValue<T>(key, defaultValue?)` | — | `T` (`string`, `number`, `boolean` ou `null`) |

Adapters (memória, GrowthBook, LaunchDarkly): veja [Feature flags](./feature-flags.md).

### Mensagem de erro de API — `useDescribeApiError`

`describeApiError` com as frases de "offline" e "validação" traduzidas pelo
`I18nProvider` mais próximo (chaves `tempest.error.offline` e
`tempest.error.validation`), caindo para a frase embutida em pt-BR ou en conforme o
locale. Sem provider, usa pt-BR.

```tsx
import { Text } from 'react-native';

import { useAsync, useDescribeApiError } from 'tempest-react-native-sdk/hooks';

export default function ProfileLoader({ load }: { load: () => Promise<string> }) {
  const describe = useDescribeApiError();
  const profile = useAsync(load, [], { immediate: true });

  if (profile.isError) {
    return <Text>{describe(profile.error, 'Não foi possível carregar o perfil.')}</Text>;
  }
  return <Text>{profile.data ?? '…'}</Text>;
}
```

O terceiro argumento aceita as mesmas opções de `describeApiError` (`codes`,
`statuses`, `useDetail`, e as frases, que vencem as traduzidas). Veja [HTTP](./http.md)
e [i18n](./i18n.md).

### Server-Sent Events — `useEventStream` / `useTicketEventStream`

Abrem um stream SSE enquanto o componente está montado e fecham no unmount.

```tsx
import { Text } from 'react-native';

import { useEventStream } from 'tempest-react-native-sdk/hooks';

interface Notice {
  title: string;
}

export default function LiveNotices({ userId }: { userId: string | null }) {
  const { status, lastMessage, reconnect } = useEventStream<Notice>(
    'https://api.example.com/notifications/stream',
    { enabled: userId !== null, sessionKey: userId }
  );

  return (
    <Text onPress={reconnect}>
      {status} · {lastMessage?.data.title ?? 'sem novidades'}
    </Text>
  );
}
```

| Opção extra | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | `false` não abre o stream |
| `sessionKey` | `string \| number \| boolean \| null \| undefined` | — | mudar fecha, limpa `lastMessage` e reabre (use o id do usuário) |

As demais opções (`headers`, `namedEvents`, `maxRetries`, `schema`, `onMessage`,
`onError`…) são as de `createEventStream` em `tempest-react-native-sdk/sse`. Retorna
`{ status, lastMessage, reconnect }`; `status` é `'idle' | 'connecting' | 'open' |
'closed' | 'error'`.

!!! warning
    Uma `url` string reabre o stream quando muda; uma `url` função **não** (uma arrow
    inline é nova a cada render), e a mais recente é chamada na próxima conexão.

`useTicketEventStream` pede um ticket novo a cada conexão por um cliente autenticado e
monta a URL do stream:

```tsx
import { Text } from 'react-native';

import { useTicketEventStream } from 'tempest-react-native-sdk/hooks';
import { createApiClient } from 'tempest-react-native-sdk/http';

const API_URL = 'https://api.example.com';
const api = createApiClient({ baseURL: API_URL });

export default function TicketStream({ userId }: { userId: string | null }) {
  const { status } = useTicketEventStream<{ title: string }>({
    client: api,
    baseURL: API_URL,
    enabled: userId !== null,
    sessionKey: userId,
    onMessage: ({ data }) => console.log(data.title),
  });

  return <Text>{status}</Text>;
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `client` | `{ post, url? }` | — | cliente autenticado que pede o ticket |
| `baseURL` | `string` | — | monta a URL quando `client.url` não existe |
| `prefix` | `string` | `'/sse'` | prefixo do router |
| `ticketParam` | `string` | `'ticket'` | query param que leva o ticket |

!!! info "Diferença do web"
    Não há ligação automática com um cliente `createTempestAuth`: passe `sessionKey`
    (o id do usuário) em todo stream que carrega dados de um usuário.

### Cobrança Pix — `usePixCharge`

Acompanha uma cobrança Pix até o backend dizer que ela é final. O app **nunca** decide
que um Pix foi pago: o hook só repassa o que `refresh` / `subscribe` informam e para de
consultar num estado final.

```tsx
import { Text } from 'react-native';

import { usePixCharge } from 'tempest-react-native-sdk/hooks';
import { createApiClient } from 'tempest-react-native-sdk/http';
import { type PixCharge } from 'tempest-react-native-sdk/payments';

const api = createApiClient({ baseURL: 'https://api.example.com' });

export default function PixStatus({ created }: { created: PixCharge }) {
  const { charge, error } = usePixCharge(created, {
    refresh: (signal) => api.get<PixCharge>(`/api/pix/${created.provider_charge_id}`, { signal }),
  });

  return (
    <Text>
      {charge.status}
      {error ? ' · sem conexão, tentando de novo' : ''}
    </Text>
  );
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `refresh` | `(signal: AbortSignal) => Promise<PixCharge>` | — | relê a cobrança a cada `intervalMs` |
| `subscribe` | `(emit) => () => void` | — | push (SSE, WebSocket) em vez de polling |
| `intervalMs` | `number` | `5000` | período do polling |

Uma atualização só é aceita se for da mesma cobrança, nunca volta de um estado final, e
uma cobrança `paid` só vai para `refunded` ou `charged_back`. Uma falha mantém a última
cobrança boa e aparece em `error`. Para a tela pronta, veja `PixCheckout` em
`tempest-react-native-sdk/payments`.

### Câmera e galeria — `useCamera` / `CameraContext`

Foto e galeria com estado de permissão. O adapter vem do argumento, depois do
`CameraContext`, e por fim do adapter padrão sobre `expo-image-picker`.

```tsx
import { Button, Image, Text, View } from 'react-native';

import { useCamera } from 'tempest-react-native-sdk/hooks';

export default function AvatarPicker() {
  const camera = useCamera();

  return (
    <View>
      {camera.status === 'blocked' ? (
        <Button title="Abrir ajustes" onPress={() => void camera.openSettings()} />
      ) : (
        <Button
          title="Tirar foto"
          disabled={camera.isCapturing}
          onPress={() => void camera.capturePhoto({ facing: 'front', allowsEditing: true, aspect: [1, 1] })}
        />
      )}
      <Button title="Escolher da galeria" onPress={() => void camera.pickFromLibrary({ quality: 0.8 })} />
      {camera.error ? <Text>{camera.error}</Text> : null}
      {camera.lastCapture ? (
        <Image source={{ uri: camera.lastCapture.uri }} style={{ width: 96, height: 96 }} />
      ) : null}
    </View>
  );
}
```

| Campo | Descrição |
| --- | --- |
| `status` | `'undetermined' \| 'granted' \| 'denied' \| 'blocked'` |
| `isAvailable` / `isCapturing` | câmera existe / captura em andamento |
| `error` | mensagem da última falha, ou `null` |
| `lastCapture` | `{ uri, width?, height?, mimeType?, fileSize?, base64? }` ou `null` |
| `capturePhoto(options?)` / `pickFromLibrary(options?)` | resolvem com a mídia, ou `null` se cancelado/falhou |
| `requestPermission()` / `refreshStatus()` / `openSettings()` | fluxo de permissão |
| `clearCapture()` | limpa `lastCapture` e `error` |

`capturePhoto` e `pickFromLibrary` aceitam `{ facing, quality, allowsEditing, aspect,
base64 }`. Os métodos nunca rejeitam: a falha vai para `error`.

!!! tip "Testes"
    Forneça um adapter falso para a árvore toda:
    `<CameraContext.Provider value={createMockCameraAdapter()}>`, com
    `createMockCameraAdapter` de `tempest-react-native-sdk/camera`.

!!! warning
    As mensagens de `error` geradas pelo próprio hook estão em inglês e não passam pelo
    i18n. Mostre uma frase sua quando `error` não for `null`.

### Lanterna — `useTorch`

Estado da lanterna para um `CameraView` do `expo-camera`. No nativo a lanterna é a prop
declarativa `enableTorch`, então o hook recebe se a câmera está ativa e você renderiza
`<CameraView enableTorch={torch.on} />`.

```tsx
import { CameraView } from 'expo-camera';
import { Button, View } from 'react-native';

import { useTorch } from 'tempest-react-native-sdk/hooks';

export default function Scanner({ active }: { active: boolean }) {
  const torch = useTorch(active);

  return (
    <View style={{ flex: 1 }}>
      {active ? <CameraView style={{ flex: 1 }} enableTorch={torch.on} /> : null}
      <Button title={torch.on ? 'Apagar' : 'Acender'} disabled={!torch.supported} onPress={() => void torch.toggle()} />
    </View>
  );
}
```

Retorna `{ supported, on, set(next), toggle() }`; `set` e `toggle` resolvem `false` se a
câmera não estiver ativa.

!!! info "Diferença do web"
    O hook do web recebe um `MediaStream`. Aqui `supported` só quer dizer "há câmera
    montada": o `expo-camera` não informa se existe lâmpada, e uma câmera frontal sem
    flash simplesmente fica escura.

### Dispositivos de mídia — `useMediaDevices`

No web é o `useMediaDevices` do web SDK (`enumerateDevices` + `devicechange`). **Android e
iOS não têm API de enumeração** alcançável pelos módulos Expo, então lá o hook devolve
`supported: false` e listas vazias.

```tsx
import { Text, View } from 'react-native';

import { useMediaDevices } from 'tempest-react-native-sdk/hooks';

export default function MicPicker() {
  const { supported, audioInputs, labelsAvailable } = useMediaDevices();

  if (!supported) return <Text>O sistema escolhe o microfone.</Text>;
  return (
    <View>
      {audioInputs.map((device) => (
        <Text key={device.deviceId}>{labelsAvailable ? device.label : 'Microfone'}</Text>
      ))}
    </View>
  );
}
```

Retorna `{ devices, audioInputs, audioOutputs, videoInputs, labelsAvailable, supported,
refresh }`. No nativo, escolha a câmera com a prop `facing` do `CameraView` e deixe o
sistema rotear o áudio.

### Qualidade de conexão WebRTC — `useLinkStats`

Amostra vazão, resolução e round trip de uma conexão enquanto ela está `"connected"`.

```tsx
import { Text } from 'react-native';

import { useLinkStats } from 'tempest-react-native-sdk/hooks';
import { type WebRtcStatsSource } from 'tempest-react-native-sdk/webrtc';

export default function CallQuality({ connection }: { connection: WebRtcStatsSource | null }) {
  const stats = useLinkStats(connection, { intervalMs: 1000 });

  return <Text>{stats ? `${stats.kbps} kbps · ${stats.rttMs ?? '—'} ms` : 'medindo…'}</Text>;
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `intervalMs` | `number` | `2000` | período de amostragem |
| `pauseWhenHidden` | `boolean` | `true` | para de medir em segundo plano (a chamada continua) |
| `kind` | `'video' \| 'audio' \| 'all'` | `'video'` | que mídia a vazão conta |

Devolve o último `LinkStats` (`kbps`, `width`, `height`, `fps`, `rttMs`,
`availableKbps`…) ou `null` antes da primeira amostra.

!!! info "Diferença do web"
    "Escondido" vem do `AppState` (`background` e também o `inactive` do iOS). O SDK não
    traz o `react-native-webrtc`: a conexão é tipada só por `getStats()` +
    `connectionState`, então passe a do módulo WebRTC que o app instalou.

### Chat de IA em streaming — `useAIChatStream`

Conduz o componente `AIChat` a partir de qualquer fonte de streaming (um async iterator
ou um callback de chunks), sem depender de SDK de rede. Não existe no web SDK: entrou
aqui porque o React Native não tem `EventSource` e todo app acabava escrevendo esta
máquina de estados.

```tsx
import { useAIChatStream } from 'tempest-react-native-sdk/hooks';
import { AIChat } from 'tempest-react-native-sdk/ui';

async function* fakeModel(prompt: string, signal: AbortSignal): AsyncGenerator<string> {
  for (const word of `Você perguntou: ${prompt}`.split(' ')) {
    if (signal.aborted) return;
    await new Promise((resolve) => setTimeout(resolve, 80));
    yield `${word} `;
  }
}

export default function Assistant() {
  const chat = useAIChatStream({
    stream: ({ prompt, signal }) => fakeModel(prompt, signal),
    model: 'demo',
    onError: (error) => console.warn(error),
  });

  return (
    <AIChat
      messages={chat.messages}
      onSend={chat.onSend}
      onStop={chat.onStop}
      onRegenerate={chat.onRegenerate}
      onRetry={chat.onRetry}
      onEditSubmit={chat.onEditSubmit}
    />
  );
}
```

| Opção | Tipo | Descrição |
| --- | --- | --- |
| `stream` | `AIChatStreamSource` | recebe `{ prompt, messages, signal, emit }`; devolve um `AsyncIterable` de chunks ou empurra por `emit` |
| `initialMessages` | `readonly AIChatMessage[]` | transcrição inicial |
| `model` | `string` | nome gravado nos turnos do assistente |
| `onError` | `(error: unknown) => void` | todo erro do stream (abort não conta) |

Um chunk é uma `string` ou `{ content?, reasoning? }`, sempre acrescentado. Retorna
`messages`, `generating`, `setMessages` e os callbacks que casam com as props do
`AIChat`. O turno em voo é abortado no unmount.

### Caixa de notificações — `useNotificationInbox`

Estado local das notificações recebidas: mais nova primeiro, sem duplicar por `id`, com
limite. Combina com o `NotificationCenter` de `tempest-react-native-sdk/ui`.

```tsx
import { Button, Text, View } from 'react-native';

import { useNotificationInbox, type NotificationItem } from 'tempest-react-native-sdk/hooks';

const WELCOME: NotificationItem[] = [{ id: 'welcome', title: 'Bem-vindo!', receivedAt: Date.now() }];

function persist(items: readonly NotificationItem[]): void {
  console.log('salvar', items.length);
}

export default function Inbox() {
  const inbox = useNotificationInbox({ initialItems: WELCOME, limit: 50, onChange: persist });

  return (
    <View>
      <Text>{inbox.unreadCount} não lidas</Text>
      {inbox.items.map((item) => (
        <Text key={item.id} onPress={() => inbox.markRead(item.id)}>
          {item.read ? '' : '• '}
          {item.title}
        </Text>
      ))}
      <Button title="Marcar todas como lidas" onPress={inbox.markAllRead} />
    </View>
  );
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `initialItems` | `readonly NotificationItem[]` | `[]` | entradas iniciais (o que a API devolveu) |
| `listenToServiceWorker` | `boolean` | `true` | só tem efeito no web |
| `messageType` | `string` | `'tempest:notification'` | `type` aceito do service worker |
| `limit` | `number` | `100` | as mais antigas saem além disso |
| `onChange` | `(items) => void` | — | lugar de persistir a lista |

Retorna `{ items, unreadCount, add, markRead, markUnread, markAllRead, remove, clear }`.

!!! warning
    Declare `onChange` fora do componente (ou com `useCallback`). Todos os handlers
    dependem da identidade dele: uma arrow inline muda `add` e cia. a cada render, e um
    `useEffect` que chama `add` passa a rodar em loop.

!!! info "Diferença do web"
    Android e iOS não têm service worker. Alimente a caixa com `add` a partir de um
    listener do `expo-notifications` (veja `tempest-react-native-sdk/push`).

## Hooks do web que não existem aqui

| Hook do web | No nativo |
| --- | --- |
| `useResizeObserver` | `onLayout` da view |
| `useIntersectionObserver` | `onViewableItemsChanged` do `FlatList` |
| `useScrollLock` | `scrollEnabled` do `ScrollView` |
| `useScrollOverflow` | `onContentSizeChange` / `onLayout` do `ScrollView` |
| `useFocusTrap` | o `Modal` nativo já isola o foco de acessibilidade |
| `useClickOutside` | `Pressable` de fundo / `Modal` |
| `useHover` | não há hover em tela de toque |
| `useKeyboardShortcut`, `useEventListener` | sem eventos globais de DOM/teclado no mobile |
| `useDocumentTitle`, `useFavicon` | o título vem do header do Expo Router |
| `useFullscreen`, `useFullscreenElement` | o app já é tela cheia; configure pela `StatusBar` |
| `useBeforeInstallPrompt`, `useInstallPrompt`, `useServiceWorkerUpdate` | PWA; para atualizar o app use `expo-updates` |
| `useStorageEstimate`, `useObjectUrl` | APIs de navegador; no nativo use URIs de arquivo |

Alguns hooks do web vivem em outro subpath no nativo, porque dependem de um módulo
Expo: `useOnline` em `/offline`, `useClipboard` e `useShare` em `/share`,
`useGeolocation` em `/geo`, `useAudio` em `/audio`.

## Recapitulando

- `tempest-react-native-sdk/hooks` traz os mesmos hooks do web SDK, com a mesma
  assinatura, reimplementados sobre APIs nativas (`useWindowDimensions`, `AppState`,
  `AccessibilityInfo`).
- Estado: `useToggle`, `useDisclosure`, `useCounter`, `useListState`, `useMap`,
  `useSet`, `useQueue`, `usePagination`, `useDraftFilters`, `useClientFilter`.
- Tempo: `useAsync`, `usePoll`, `useDebounce`, `useThrottle`, `useInterval`,
  `useTimeout`, `useCountdown`, `useTypewriter`.
- Onde não há evento global no nativo, o hook devolve props para espalhar
  (`useLongPress`, `usePushToTalk`) ou pede uma ajuda (`notifyUserActivity` no
  `useIdle`).
- `useLocalStorage` é assíncrono: espere `hydrated` antes de decidir pela tela.
- Os hooks de integração (`useEventStream`, `usePixCharge`, `useCamera`,
  `useAIChatStream`, `useNotificationInbox`…) ligam os módulos do SDK ao ciclo de vida
  do componente.
