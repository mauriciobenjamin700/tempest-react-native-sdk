# APIs de plataforma

Quase tudo no SDK funciona igual em Android, iOS e web. Mas algumas coisas só existem
(ou só existem direito) numa plataforma: o haptic do iPhone, o botão voltar do Android,
o FAB do Material. Para elas existem dois subpaths separados: `tempest-react-native-sdk/ios`
e `tempest-react-native-sdk/android`. 🍎🤖

Nesta página você adiciona três toques nativos ao app de tarefas.

## Instale as peers

```bash
npx expo install @expo/ui expo-glass-effect expo-haptics expo-symbols
```

`/ios` usa as quatro; `/android` usa só `@expo/ui`. O Metro empacota o mesmo código para
todas as plataformas, então instale mesmo que você só rode em uma delas.

!!! note "Expo Go ou development build"
    Os controles nativos usam módulos como o `@expo/ui`. Se o Expo Go da sua versão não
    trouxer algum deles, gere um *development build*
    (`npx expo run:android|ios` ou `npx eas-cli@latest build --profile development`).

## A regra de ouro

Um componente ou hook de `/ios` renderizado no Android (ou vice-versa) **lança um erro em
desenvolvimento** e não faz nada em produção. Então toda chamada precisa de uma guarda.
Há duas formas:

1. **`Platform.OS`** no ponto da chamada, para coisas pequenas.
2. **Arquivos por plataforma** (`Nome.android.tsx`, `Nome.ios.tsx`), que o Metro escolhe
   sozinho, para componentes inteiros.

Você vai usar as duas.

## 1. Haptic ao salvar (iOS)

Crie um helper com a guarda por `Platform.OS`:

```ts title="src/lib/feedback.ts"
import { Platform } from 'react-native';

import { triggerHaptic } from 'tempest-react-native-sdk/ios';

export async function successFeedback(): Promise<void> {
  if (Platform.OS === 'ios') {
    await triggerHaptic('success');
  }
}
```

`triggerHaptic(preset)` aceita presets com significado, não intensidades soltas:
`'selection'`, `'success'`, `'warning'`, `'error'`, `'light'`, `'medium'`... A tabela
`HAPTIC_PRESETS` descreve quando usar cada um.

Chame no modal de nova tarefa, logo depois de salvar:

```tsx title="src/app/new-task.tsx"
import { router } from 'expo-router';

import { FormField, FormProvider, useForm } from 'tempest-react-native-sdk/forms';
import { describeApiError } from 'tempest-react-native-sdk/http';
import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
import { Button, Input, useToast } from 'tempest-react-native-sdk/ui';

import { useCreateTodo, type NewTodo } from '../api/todos';
import { successFeedback } from '../lib/feedback';

export default function NewTaskScreen() {
  const toast = useToast();
  const createTodo = useCreateTodo();
  const form = useForm<NewTodo>({ defaultValues: { title: '' }, mode: 'onBlur' });

  async function save(values: NewTodo) {
    try {
      await createTodo.mutateAsync({ title: values.title.trim() });
      void successFeedback();
      toast.success('Tarefa criada!');
      router.back();
    } catch (error) {
      toast.error(describeApiError(error, 'Não foi possível criar a tarefa.'));
    }
  }

  return (
    <ScreenLayout edges={['left', 'right', 'bottom']}>
      <FormProvider {...form}>
        <FormField
          name="title"
          label="Título"
          helperText="O que você precisa fazer?"
          required
          rules={{
            required: 'Informe o título',
            minLength: { value: 3, message: 'Use pelo menos 3 letras' },
          }}>
          <Input placeholder="Comprar pão" autoFocus />
        </FormField>

        <Button
          label={form.formState.isSubmitting ? 'Salvando...' : 'Salvar'}
          disabled={form.formState.isSubmitting}
          onPress={form.handleSubmit(save)}
        />
      </FormProvider>
    </ScreenLayout>
  );
}
```

## 2. FAB no Android, botão no resto

No Android, a ação principal de uma lista costuma ser um *floating action button*. Crie
duas versões do mesmo componente. A padrão, usada no iOS e na web:

```tsx title="src/components/AddTaskButton.tsx"
import { router } from 'expo-router';

import { Button } from 'tempest-react-native-sdk/ui';

export function AddTaskButton() {
  return <Button label="Nova tarefa" onPress={() => router.push('/new-task')} />;
}
```

E a do Android, com o mesmo nome e a mesma assinatura:

```tsx title="src/components/AddTaskButton.android.tsx"
import { router } from 'expo-router';
import { Text } from 'react-native';

import { MaterialFloatingActionButton } from 'tempest-react-native-sdk/android';

export function AddTaskButton() {
  return (
    <MaterialFloatingActionButton
      icon={<Text style={{ color: 'white', fontSize: 24 }}>+</Text>}
      label="Nova tarefa"
      accessibilityLabel="Nova tarefa"
      onPress={() => router.push('/new-task')}
    />
  );
}
```

Quem importa `./AddTaskButton` não sabe que existem duas: o Metro entrega o
`.android.tsx` no Android e o `.tsx` no resto. O FAB se posiciona sozinho no canto
(`position`, padrão `'bottom-right'`); `size` e `variant` (`'primary'` ou `'surface'`)
ajustam o visual.

## 3. Voltar duas vezes para sair (Android)

Hooks não podem ser chamados condicionalmente, então a guarda aqui também é por arquivo.
A versão do Android usa o hook:

```tsx title="src/components/DoubleBackToExit.android.tsx"
import { useAndroidDoubleBackToExit } from 'tempest-react-native-sdk/android';

export function DoubleBackToExit() {
  useAndroidDoubleBackToExit({ message: 'Toque em voltar de novo para sair' });
  return null;
}
```

A versão padrão não faz nada:

```tsx title="src/components/DoubleBackToExit.tsx"
export function DoubleBackToExit() {
  return null;
}
```

## Juntando na aba de tarefas

```tsx title="src/app/(tabs)/index.tsx"
import { StyleSheet, View } from 'react-native';

import { describeApiError } from 'tempest-react-native-sdk/http';
import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
import {
  Badge,
  ErrorState,
  ListSection,
  ListTile,
  Spinner,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { useTodos } from '../../api/todos';
import { AddTaskButton } from '../../components/AddTaskButton';
import { DoubleBackToExit } from '../../components/DoubleBackToExit';

export default function TasksScreen() {
  const todos = useTodos();

  return (
    <View style={styles.root}>
      <DoubleBackToExit />
      <ScreenLayout edges={['top', 'left', 'right']}>
        <ThemedText type="title">Minhas tarefas</ThemedText>

        {todos.isPending ? (
          <Spinner size="lg" caption="Carregando tarefas" />
        ) : todos.isError ? (
          <ErrorState
            description={describeApiError(todos.error, 'Não foi possível carregar as tarefas.')}
            onRetry={() => void todos.refetch()}
          />
        ) : (
          <ListSection title={`${todos.data?.length ?? 0} tarefa(s)`}>
            {(todos.data ?? []).map((todo) => (
              <ListTile
                key={todo.id}
                title={todo.title}
                rightSlot={
                  <Badge
                    label={todo.completed ? 'Feita' : 'Pendente'}
                    variant={todo.completed ? 'success' : 'neutral'}
                  />
                }
              />
            ))}
          </ListSection>
        )}
      </ScreenLayout>
      <AddTaskButton />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
```

??? info "O que mais tem em `/ios`"
    Controles SwiftUI de verdade via `@expo/ui`: `DatePicker`, `Select`, `Switch` e
    `ContextMenu`; `NativeSheet`, o sheet do SwiftUI com detents (`medium`, `large`,
    fração ou altura fixa), grabber e swipe para fechar; `GlassSurface` e `useLiquidGlass`
    para o Liquid Glass do iOS 26; `SFSymbol` com nomes tipados (um erro de digitação não compila).

??? info "O que mais tem em `/android`"
    Controles Jetpack Compose: `MaterialDatePicker` e `MaterialChipGroup`; snackbar
    (`MaterialSnackbarProvider` + `useMaterialSnackbar`) e `showAndroidToast`;
    `useAndroidBackHandler` para tratar o voltar; e `useMaterialYouThemeOverrides`, que
    transforma as cores dinâmicas do aparelho em overrides de tema.

!!! tip "O contrato completo"
    Quais regras valem para os subpaths de plataforma, e por que a raiz nunca os importa,
    está em [Contrato de plataforma](../advanced/platform-contract.md).

!!! check "Funcionou?"
    No Android: o FAB aparece no canto, e apertar voltar na lista mostra o aviso antes de
    sair. No iPhone: salvar uma tarefa dá um toque de sucesso. Na web: o botão comum
    continua lá.

## 4. Gráficos, auth, tabular e WebRTC (novidades da 0.2.0)

Além das APIs de plataforma, quatro subpaths de domínio ganharam recursos novos:

- **`/charts` (`RadarChart` + escalas):**
  `RadarChart` desenha séries sobre grade poligonal em `react-native-svg`, e
  `sequentialScale` / `divergingScale` / `scaleSteps` devolvem cores hex resolvidas do
  tema (`light` ou `dark`) em vez de variáveis CSS.
- **`/auth` (`createTempestAuth`):**
  fábrica completa com `createAuthStore`, `createApiClient` e `createSecureStorage`
  (Keychain/Keystore via `expo-secure-store`). Valida `access_token` estritamente,
  executa `parseUser` antes de commitar a sessão e aguarda refresh em voo no `logout()`.
- **`/tabular` (`loadEdgePackage`):**
  lê e valida `manifest.json` (`SUPPORTED_MANIFEST_SCHEMA`), faz cache em memória e
  escolhe o runtime `compact` ou `onnx` (com fallback para `compact` quando
  `onnxruntime-react-native` não está instalado).
- **`/webrtc` (data channels):**
  `createPeerMesh` agora expõe `openDataChannel(peerId, label, init)` e os callbacks
  `onDataChannel` e `onDataMessage`. O ofertante cria um canal interno de bootstrap
  (`BOOTSTRAP_DATA_CHANNEL_LABEL = '__tempest_bootstrap__'`) para negociar SCTP já na
  primeira oferta; um par web que responda a ofertas deste SDK deve filtrar esse mesmo
  label no seu `ondatachannel`.

```tsx
import { createTempestAuth } from 'tempest-react-native-sdk/auth';
import { RadarChart, sequentialScale } from 'tempest-react-native-sdk/charts';
import { loadEdgePackage } from 'tempest-react-native-sdk/tabular';
import { createPeerMesh } from 'tempest-react-native-sdk/webrtc';

const color = sequentialScale({ min: 0, max: 100, theme: 'dark' });
const auth = createTempestAuth({ baseURL: 'https://api.exemplo.com', mePath: '/api/auth/me' });
const pkg = await loadEdgePackage('https://cdn.exemplo.com/models/risk');
const mesh = createPeerMesh({
  slots: [{ name: 'mic', kind: 'audio' }],
  send,
  onDataMessage: (peerId, label, data) => console.log(peerId, label, data),
});
```

## Gráficos e mapas em tempo real (`/charts` e `/geo`)

Os gráficos cartesianos (`AreaChart`, `BarChart`, `LineChart`) suportam
`xAxisFormatter`, `tooltipLabelFormatter`, `referenceLines` (que estendem o domínio Y) e
`seriesStyle` (`dashed`, `strokeWidth`). Todos os cinco gráficos (`Area`, `Bar`, `Line`,
`Pie`, `Radar`) aceitam `loading` e `emptyState` sem montar `<Svg>` enquanto carregam ou
estão vazios:

```tsx
import { LineChart } from 'tempest-react-native-sdk/charts';

<LineChart
  data={metrics}
  index="ts"
  categories={['p50', 'p95']}
  xAxisFormatter={(raw) => new Date(Number(raw)).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
  referenceLines={[{ y: 250, label: 'SLA 250 ms' }]}
  seriesStyle={{ p95: { dashed: true, strokeWidth: 2 } }}
  loading={isLoading}
/>
```

Para viagens em tempo real, use `LiveRouteMap` e `LiveRouteMapLegend` de `/geo`:

```tsx
import { LiveRouteMap, LiveRouteMapLegend } from 'tempest-react-native-sdk/geo';

<LiveRouteMap
  route={route}
  trail={trail}
  markers={markers}
  vehicle={{ position, heading, label: 'Ônibus 42' }}
  follow
  etaLabel="Chegada estimada em 6 minutos"
/>
<LiveRouteMapLegend />
```

!!! tip "Arrastar e modo seguir"
    Arrastar o mapa com `follow` ligado pausa o acompanhamento automático e exibe o botão
    **Recentralizar**. Dentro de um `ScrollView` vertical, passe `panEnabled={false}` para
    evitar disputa de gesto com a rolagem. Quando `roads` é informado, o veículo e a trilha
    sofrem snap HMM no grafo viário sem rede externa.

## Recap

- APIs de uma plataforma só vêm de `/ios` ou `/android`.
- Fora da plataforma certa elas lançam erro em desenvolvimento: sempre guarde a chamada.
- `Platform.OS` para chamadas pontuais; arquivos `.android.tsx`/`.ios.tsx` para
  componentes e hooks.

🎉 **Parabéns, você terminou o tutorial!** Seu app tem tema próprio, abas, dados de uma
API, formulário validado, preferências salvas e toques nativos em cada plataforma.

Daqui, o [Guia avançado](../advanced/subpaths.md) aprofunda subpaths, testes e o fluxo de
desenvolvimento, e a [Referência](../reference/subpaths.md) lista tudo o que o pacote
exporta.
