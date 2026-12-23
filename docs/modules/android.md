# Android (`/android`)

`tempest-react-native-sdk/android` reúne o que **só existe, ou só existe com fidelidade, no
Android**: as cores dinâmicas do Material You, controles Jetpack Compose (via `@expo/ui`), o
snackbar do Material 3, o toast do sistema, o FAB do Material e o botão voltar. 🤖

Cada componente visual daqui tem um irmão multiplataforma em `/ui` (`DatePicker`,
`ToggleGroup`, `FloatingActionButton`, `ToastProvider`). Use `/android` quando você quer o
**visual e o comportamento do sistema** no Android, e `/ui` quando a mesma tela precisa
ficar igual em Android, iOS e web.

```tsx
import { MaterialDatePicker, useMaterialYouThemeOverrides } from 'tempest-react-native-sdk/android';
```

## Instalação

O subpath usa uma peer opcional:

```bash
npx expo install @expo/ui
```

`@expo/ui` é usado pelos componentes Compose (`MaterialDatePicker`, `MaterialChipGroup`,
`MaterialSnackbarProvider`) e pelas cores do Material You. `MaterialFloatingActionButton`,
`showAndroidToast` e os hooks do botão voltar usam só o React Native, mas o entry importa
tudo de uma vez, então a peer precisa estar instalada mesmo assim.

!!! info "Expo Go ou development build"
    No Android o Expo Go já traz o `@expo/ui`, então dá para testar sem build próprio. Em
    produção, como sempre, o módulo vai junto no build do EAS. Para rodar o emulador pelo
    Windows, veja [Emulador Android pelo WSL2](../wsl-android-emulator.md).

## O contrato de plataforma

Toda API deste subpath segue a regra do
[Contrato de plataforma](../advanced/platform-contract.md):

- no **Android**, funciona;
- em **outra plataforma, em desenvolvimento** (`__DEV__`), lança um `Error` com o nome da
  API e a dica de onde guardar a chamada;
- em **outra plataforma, em produção**, componentes renderizam `null`, hooks devolvem
  valores inertes e funções não fazem nada.

As exceções são os dois hooks do Material You: fora do Android, `useMaterialYouThemeOverrides`
devolve `undefined` ("sem overrides") e `useMaterialYouColors` devolve `{ colors: null,
isDynamic: false }` **também em desenvolvimento**, para caberem num `_layout.tsx` ou numa
tela comum a todas as plataformas.

Como **hooks não podem ser chamados condicionalmente**, a forma certa de usar os hooks
daqui é um arquivo por plataforma: `_layout.android.tsx` ao lado de `_layout.tsx`,
`HomeScreen.android.tsx` ao lado de `HomeScreen.tsx`. Componentes podem ficar atrás de
`Platform.OS === 'android'`. O tutorial mostra os dois jeitos em
[APIs de plataforma](../tutorial/platform-apis.md).

### `assertAndroidPlatform`

É a checagem que todo export deste subpath faz primeiro, exposta para você aplicar a mesma
regra nos seus componentes só-Android:

```tsx title="src/components/AndroidOnlyBanner.tsx"
import { assertAndroidPlatform } from 'tempest-react-native-sdk/android';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function AndroidOnlyBanner() {
  if (!assertAndroidPlatform('AndroidOnlyBanner')) {
    return null;
  }
  return <ThemedText>Só no Android</ThemedText>;
}
```

`assertAndroidPlatform(symbol: string): boolean` devolve `true` no Android, lança um
`Error` em `__DEV__` nas outras plataformas e devolve `false` em produção.

## Material You

A partir do Android 12, o sistema gera uma paleta Material 3 a partir do papel de parede
do usuário. Estas APIs leem essa paleta pelo `getMaterialColors` do `@expo/ui` e a
convertem para o tema do SDK.

### `useMaterialYouThemeOverrides`

Faz **o SDK inteiro** seguir as cores do papel de parede: devolve os overrides de claro e
escuro no formato do `themeOverrides` do `AppProviders`/`TempestProvider`.

```tsx title="src/app/_layout.android.tsx"
import { Stack } from 'expo-router';

import { AppProviders } from 'tempest-react-native-sdk';
import { useMaterialYouThemeOverrides } from 'tempest-react-native-sdk/android';

export default function RootLayoutAndroid() {
  const overrides = useMaterialYouThemeOverrides();

  return (
    <AppProviders theme={{ defaultTheme: 'system', themeOverrides: overrides }}>
      <Stack screenOptions={{ headerShown: false }} />
    </AppProviders>
  );
}
```

Também dá para chamá-lo direto no `_layout.tsx` comum: fora do Android ele devolve
`undefined`, mesmo em desenvolvimento, e o provider segue o tema padrão. O hook não precisa de contexto de tema,
então pode ser chamado **acima** do provider, como no exemplo.

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `seedColor` | `ColorValue` | — | Semente de uma paleta gerada. Com ela, a paleta vem da semente em qualquer versão do Android, não do papel de parede. |
| `contrastLevel` | `number` | `0` | Contraste da paleta semeada, de `-1` a `1`. |

Retorna `MaterialYouThemeOverrides` (`{ light: ThemeOverrides; dark: ThemeOverrides }`) no
Android, ou `undefined` fora dele, em desenvolvimento e em produção (o provider trata como
"sem overrides").

Com uma semente da marca em vez do papel de parede:

```tsx title="src/app/_layout.android.tsx"
import { Stack } from 'expo-router';

import { AppProviders } from 'tempest-react-native-sdk';
import { useMaterialYouThemeOverrides } from 'tempest-react-native-sdk/android';

export default function RootLayoutSeed() {
  const overrides = useMaterialYouThemeOverrides({ seedColor: '#7c3aed', contrastLevel: 0.5 });

  return (
    <AppProviders theme={{ themeOverrides: overrides }}>
      <Stack screenOptions={{ headerShown: false }} />
    </AppProviders>
  );
}
```

!!! info "O que muda e o que não muda"
    Fundo, superfícies, bordas, texto, `primary`/`accent` e os tokens de `danger` vêm dos
    papéis do Material 3. `success`, `warning` e as tintas deles não têm papel no Material
    3, então mantêm a paleta do Tempest.

### `useMaterialYouColors`

Lê a paleta crua, para quando você quer as cores do Material 3 sem trocar o tema todo:

```tsx title="src/components/WallpaperSwatches.tsx"
import { View } from 'react-native';

import { createTheme } from 'tempest-react-native-sdk';
import { materialColorsToThemeOverrides, useMaterialYouColors } from 'tempest-react-native-sdk/android';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function WallpaperSwatches() {
  const { colors, isDynamic } = useMaterialYouColors({ colorScheme: 'dark' });
  if (!colors) {
    return null;
  }
  const darkTheme = createTheme('dark', materialColorsToThemeOverrides(colors));

  return (
    <View style={{ gap: 8 }}>
      <ThemedText>{isDynamic ? 'Cores do papel de parede' : 'Paleta base do Material 3'}</ThemedText>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['primary', 'secondary', 'tertiary', 'error'] as const).map((role) => (
          <View key={role} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors[role] }} />
        ))}
      </View>
      <ThemedText type="caption">Fundo do tema gerado: {darkTheme.colors.background}</ThemedText>
    </View>
  );
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `colorScheme` | `'light' \| 'dark'` | aparência do sistema | Qual paleta ler. |
| `seedColor` | `ColorValue` | — | Semente de uma paleta gerada, como acima. |
| `contrastLevel` | `number` | `0` | Contraste da paleta semeada, de `-1` a `1`. |

| Retorno | Tipo | Descrição |
| --- | --- | --- |
| `colors` | `MaterialColors \| null` | Paleta Material 3 (`#RRGGBBAA`), ou `null` fora do Android (em desenvolvimento também: o hook não lança). |
| `isDynamic` | `boolean` | `true` quando a paleta vem do papel de parede (Android 12+ e sem `seedColor`). `false` é a paleta da semente ou a base do Material 3. |

!!! warning "Não é ao vivo"
    A paleta é lida de forma síncrona e memorizada por esquema/semente/contraste. Uma troca
    de papel de parede só aparece na próxima mudança de aparência ou remontagem.

### `materialColorsToThemeOverrides`

`materialColorsToThemeOverrides(colors: MaterialColors): ThemeOverrides` é a conversão pura
por trás do hook acima: recebe uma paleta Material 3 (de `useMaterialYouColors` ou do
`getMaterialColors` do `@expo/ui`) e devolve `{ colors: ... }` pronto para
`createTheme(mode, overrides)`. É a única API deste subpath que **não** checa a plataforma,
então funciona em testes e no servidor.

## `MaterialDatePicker`

O seletor de data ou hora **inline** do Material 3 (`DatePicker`/`TimePicker` do Jetpack
Compose pelo `@expo/ui`), com a API do `DatePicker` do web: `value` é uma string controlada.

```tsx title="src/screens/BirthdayField.tsx"
import { useState } from 'react';
import { View } from 'react-native';

import { MaterialDatePicker } from 'tempest-react-native-sdk/android';

export function BirthdayField() {
  const [birthday, setBirthday] = useState('');
  const [alarm, setAlarm] = useState('07:30');

  return (
    <View style={{ gap: 16 }}>
      <MaterialDatePicker
        label="Nascimento"
        value={birthday}
        onChange={setBirthday}
        max="2026-12-31"
        required
        helperText="Usamos para o parabéns"
      />
      <MaterialDatePicker label="Despertador" mode="time" value={alarm} onChange={setAlarm} is24Hour />
    </View>
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `value` | `string` | — | `YYYY-MM-DD` no modo `date`; `HH:mm` ou `HH:mm:ss` no modo `time` (sempre emite `HH:mm`); ou `''`. |
| `onChange` | `(value: string) => void` | — | Recebe o valor escolhido. |
| `mode` | `'date' \| 'time'` | `'date'` | Modo do picker. |
| `label` | `string` | — | Rótulo acima do picker. |
| `helperText` | `string` | — | Texto de ajuda; substituído por `error` quando houver. |
| `error` | `string` | — | Mensagem de erro (também pinta o picker com `danger`). |
| `min` | `string` | — | Limite inferior `YYYY-MM-DD` (só no modo `date`). |
| `max` | `string` | — | Limite superior `YYYY-MM-DD` (só no modo `date`). |
| `is24Hour` | `boolean` | configuração do aparelho | Relógio de 24 h no modo `time`. Extra do Android. |
| `placeholder` | `string` | `tempest.materialDatePicker.selectDate` / `.selectTime` (`'Selecionar data'` / `'Selecionar horário'`) | Texto do botão mostrado enquanto `value` está vazio. Extra do Android. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma do botão vazio. Extra do Android. Veja [i18n](i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |
| `required` | `boolean` | `false` | Marca o rótulo como obrigatório. |
| `disabled` | `boolean` | `false` | Desabilita o picker. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

!!! warning "Valor vazio vira um botão"
    O picker do Compose não sabe mostrar "nada escolhido" (o `@expo/ui` cai para "agora") e
    o Material 3 não avisa quando o usuário toca no dia já selecionado. Por isso, com
    `value=""`, o componente mostra um **botão** com o `placeholder`. Apertá-lo chama
    `onChange` com hoje (limitado a `min`/`max`) ou com a hora atual, e o picker abre nesse
    valor. Se o pai voltar `value` para `''`, o botão reaparece.

O componente é controlado: um `value` diferente do último escolhido (mudança do pai, reset,
escolha rejeitada) remonta o picker nele. A seleção que o picker nativo informa ao montar
nunca é repassada. Com `disabled`, uma escolha feita mesmo assim (por exemplo por uma ação
do TalkBack) não é repassada.

!!! info "Diferença do web"
    Só `date` e `time`: o Material 3 não tem picker de `datetime-local` nem de `month`. O
    picker é inline (não um campo que abre um diálogo). `wrapperClassName` vira `style`.

## `MaterialChipGroup`

Um grupo de **filter chips** do Material 3 (`FilterChip` do Compose), a versão nativa do
`ToggleGroup` do web. Funciona controlado (`value` + `onValueChange`) ou não
(`defaultValue`), com seleção única ou múltipla.

```tsx title="src/screens/TypeFilter.tsx"
import { useState } from 'react';
import { View } from 'react-native';

import { MaterialChipGroup } from 'tempest-react-native-sdk/android';

const TYPES = [
  { value: 'water', label: 'Água' },
  { value: 'fire', label: 'Fogo' },
  { value: 'grass', label: 'Planta', disabled: true },
];

export function TypeFilter() {
  const [types, setTypes] = useState<string[]>(['water']);
  const [sort, setSort] = useState('');

  return (
    <View style={{ gap: 16 }}>
      <MaterialChipGroup
        type="multiple"
        options={TYPES}
        value={types}
        onValueChange={(next) => setTypes(Array.isArray(next) ? next : [next])}
        accessibilityLabel="Tipos"
      />
      <MaterialChipGroup
        options={[
          { value: 'recent', label: 'Recentes' },
          { value: 'popular', label: 'Populares' },
        ]}
        value={sort}
        onValueChange={(next) => setSort(typeof next === 'string' ? next : '')}
        accessibilityLabel="Ordenar por"
      />
    </View>
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `options` | `MaterialChipOption[]` | — | `{ value: string; label: string; disabled?: boolean }`. |
| `type` | `'single' \| 'multiple'` | `'single'` | `single` mantém um valor (`''` quando desmarcado); `multiple`, uma lista. |
| `value` | `string \| string[]` | — | Valor controlado: `string` em `single`, `string[]` em `multiple`. |
| `defaultValue` | `string \| string[]` | `''` / `[]` | Valor inicial no modo não controlado. |
| `onValueChange` | `(value: string \| string[]) => void` | — | Recebe o próximo valor. |
| `disabled` | `boolean` | `false` | Desabilita todos os chips. |
| `accessibilityLabel` | `string` | — | Nome acessível do grupo. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

As regras de seleção são as do `ToggleGroup` do web: em `single`, tocar no chip
selecionado o desmarca (`''`); em `multiple`, o chip entra ou sai da lista. O grupo é
anunciado como `radiogroup` (`single`) ou `group` (`multiple`), e o Compose expõe o estado
de cada chip ao TalkBack.

!!! tip "Estreite o tipo do valor"
    `value` e `onValueChange` usam `string | string[]` nos dois modos. Guarde o estado com o
    tipo do seu modo e converta no callback, como no exemplo.

!!! info "Diferença do web"
    Os chips vêm de `options`, não de filhos `ToggleGroupItem`, porque chips do Compose não
    hospedam filhos React Native.

## `MaterialFloatingActionButton`

O botão de ação flutuante do Material 3, com os mesmos props do `FloatingActionButton` do
web. Fica **redondo** só com `icon` e vira uma **pílula estendida** quando há `label`.

```tsx title="src/screens/TasksScreen.tsx"
import { View } from 'react-native';

import { MaterialFloatingActionButton, showAndroidToast } from 'tempest-react-native-sdk/android';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function TasksScreen() {
  return (
    <View style={{ flex: 1 }}>
      <ThemedText>Lista de tarefas</ThemedText>
      <MaterialFloatingActionButton
        icon="+"
        accessibilityLabel="Nova tarefa"
        onPress={() => showAndroidToast('Criar tarefa')}
      />
    </View>
  );
}
```

Estendido e inline:

```tsx title="src/components/ExtendedFab.tsx"
import { MaterialFloatingActionButton } from 'tempest-react-native-sdk/android';

export function ExtendedFab() {
  return (
    <MaterialFloatingActionButton
      position="none"
      size="lg"
      variant="surface"
      icon="✎"
      label="Escrever"
      onPress={() => undefined}
    />
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `icon` | `ReactNode` | — | Ícone. Obrigatório. |
| `label` | `ReactNode` | — | Com ele, o FAB vira estendido (ícone + texto). |
| `position` | `'bottom-right' \| 'bottom-left' \| 'none'` | `'bottom-right'` | Canto (absoluto, relativo ao pai) ou `'none'` para inline. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | 40, 56 ou 72 dp, como no web. O FAB grande do Material 3 tem 96 dp: use `style`. |
| `variant` | `'primary' \| 'surface'` | `'primary'` | `primary` é o fundo `primarySolid` com `primaryOnSolid`; `surface`, o fundo de superfície com `text`. |
| `disabled` | `boolean` | `false` | Desabilita o botão. |
| `onPress` | `PressableProps['onPress']` | — | Ação do toque. |
| `aria-label` / `accessibilityLabel` | `string` | texto do `label` | Nome para o TalkBack (`aria-label` vence, como no web). |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do botão. |

Aceita também os outros `PressableProps` (`onLongPress`, `testID`, ...). O ripple e a
elevação seguem o Material 3.

!!! warning "FAB só com ícone precisa de nome"
    Sem `label`, o TalkBack não tem o que ler: o ícone fica escondido da acessibilidade.
    Passe `aria-label` (ou `accessibilityLabel`); sem nenhum deles, o FAB avisa no console
    em desenvolvimento.

!!! tip "Cores do ícone"
    Só ícones de texto (`string`/`number`) recebem a cor certa (`primaryOnSolid` em `primary`,
    `text` em `surface`). Um elemento (um SVG, por exemplo) não é recolorido: passe uma cor
    com contraste.

!!! info "Diferença do web"
    O React Native não tem `position: fixed`. `position` posiciona o FAB com `absolute`
    dentro do pai, então renderize-o como filho direto do contêiner da tela. `onClick` vira
    `onPress`, `aria-label` vira `accessibilityLabel` e `className` vira `style`.

## Snackbar e toast

### `MaterialSnackbarProvider` e `useMaterialSnackbar`

O `SnackbarHost` do Material 3 (Compose pelo `@expo/ui`): mensagens curtas na parte de
baixo, com ação opcional e fila. É o irmão nativo do `ToastProvider`/`useToast` do web.

Envolva o app (ou a parte dele que mostra snackbars):

```tsx title="src/app/_layout.android.tsx"
import { Stack } from 'expo-router';

import { MaterialSnackbarProvider } from 'tempest-react-native-sdk/android';

export default function AndroidRootLayout() {
  return (
    <MaterialSnackbarProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </MaterialSnackbarProvider>
  );
}
```

E mostre de qualquer componente abaixo:

```tsx title="src/components/DeleteItemButton.tsx"
import { useMaterialSnackbar } from 'tempest-react-native-sdk/android';
import { Button } from 'tempest-react-native-sdk/ui';

export function DeleteItemButton({ onUndo }: { onUndo: () => void }) {
  const { show } = useMaterialSnackbar();

  async function remove() {
    const result = await show({ message: 'Item removido', actionLabel: 'Desfazer', duration: 'long' });
    if (result === 'actionPerformed') {
      onUndo();
    }
  }

  return <Button label="Remover" onPress={() => void remove()} />;
}
```

`show(options): Promise<MaterialSnackbarResult>` resolve com `'actionPerformed'` quando a
ação é tocada e `'dismissed'` no tempo esgotado ou ao fechar. Chamadas feitas enquanto um
snackbar está na tela **esperam a vez**, como no `SnackbarHostState` do Compose.

| Opção de `show` | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `message` | `string` | — | Texto. |
| `actionLabel` | `string` | — | Rótulo do botão de ação. Sem ele, não há ação. |
| `withDismissAction` | `boolean` | `false` | Mostra um ícone de fechar. |
| `duration` | `'short' \| 'long' \| 'indefinite'` | `'short'` sem ação, `'indefinite'` com ação | Tempo na tela, como no Compose. |

| Prop do provider | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | O app. |
| `containerColor` | `ColorValue` | `inverseSurface` do Material 3 | Cor do fundo. |
| `contentColor` | `ColorValue` | `inverseOnSurface` | Cor da mensagem. |
| `actionContentColor` | `ColorValue` | `inversePrimary` | Cor do rótulo da ação. |
| `dismissActionContentColor` | `ColorValue` | — | Cor do ícone de fechar. |
| `actionOnNewLine` | `boolean` | `false` | Põe a ação abaixo da mensagem, para rótulos longos. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da view raiz (tamanho cheio). |

O snackbar fica `Math.max(insetInferior, theme.spacing.lg)` acima da borda de baixo, então
a barra de navegação edge-to-edge nunca o cobre. Ele é anunciado como região viva
(`accessibilityLiveRegion="polite"`).

!!! warning "Use dentro do provider"
    No Android, `useMaterialSnackbar` fora de um `MaterialSnackbarProvider` lança
    `useMaterialSnackbar must be used inside a MaterialSnackbarProvider.`

!!! info "Fora do Android"
    Diferente dos outros componentes, o provider **nunca descarta os filhos**, porque
    envolve o app. Em produção, fora do Android, ele renderiza só `children`, e `show`
    resolve `'dismissed'` sem mostrar nada. Em `__DEV__` os dois ainda lançam erro. Para o
    mesmo código em todas as plataformas, use o
    [`useToast` do `/ui`](../components/overlay.md#toastprovider-e-usetoast).

!!! info "Diferença do web"
    A API segue o Compose (`message`, `actionLabel`, `duration`, `withDismissAction`, promise
    com o resultado), não as variantes do toast do web (`success`, `error`, ...).

### `showAndroidToast`

O `ToastAndroid` do sistema: só texto, sem ação, desenhado pelo sistema acima de todas as
janelas. Sobrevive à navegação e ao app ir para o segundo plano, e não precisa de provider.

```tsx title="src/components/CopyButton.tsx"
import { showAndroidToast } from 'tempest-react-native-sdk/android';
import { Button } from 'tempest-react-native-sdk/ui';

export function CopyButton() {
  return <Button label="Copiar código" onPress={() => showAndroidToast('Código copiado', 'long')} />;
}
```

`showAndroidToast(message: string, duration?: 'short' | 'long'): void`. `short` (padrão)
dura cerca de 2 s; `long`, cerca de 3,5 s. Para uma mensagem com ação, use o snackbar.

## Botão voltar

### `useAndroidBackHandler`

Assina o botão (ou gesto) voltar do Android enquanto o componente está montado.

```tsx title="src/screens/EditorScreen.android.tsx"
import { useState } from 'react';
import { View } from 'react-native';

import { useAndroidBackHandler } from 'tempest-react-native-sdk/android';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

export function EditorScreen() {
  const [dirty, setDirty] = useState(true);
  const [askDiscard, setAskDiscard] = useState(false);

  useAndroidBackHandler(
    () => {
      if (dirty) {
        setAskDiscard(true);
        return true;
      }
      return false;
    },
    { enabled: dirty }
  );

  return (
    <View>
      <ThemedText>{askDiscard ? 'Descartar alterações?' : 'Editando'}</ThemedText>
      <Button label="Descartar" onPress={() => setDirty(false)} />
    </View>
  );
}
```

`useAndroidBackHandler(handler: () => boolean | void, options?)`:

- devolva `true` do `handler` para **consumir** o voltar (fechar um sheet, pedir
  confirmação);
- devolva `false` ou nada para deixar o próximo handler ou o navegador tratar;
- o `handler` mais recente é sempre usado sem reassinar, então uma arrow function inline
  está ok;
- handlers registrados depois rodam primeiro, como no `BackHandler`.

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Se o handler está registrado. |

### `useAndroidDoubleBackToExit`

Um preset sobre o hook acima: o primeiro voltar mostra um `ToastAndroid` e é consumido; um
segundo voltar dentro de `timeoutMs` fecha o app (`BackHandler.exitApp()`).

```tsx title="src/screens/HomeScreen.android.tsx"
import { useAndroidDoubleBackToExit } from 'tempest-react-native-sdk/android';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function HomeScreen() {
  useAndroidDoubleBackToExit({ message: 'Press back again to exit', timeoutMs: 2500 });

  return <ThemedText>Início</ThemedText>;
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `message` | `string` | "Toque em voltar de novo para sair" (`tempest.androidBack.exitHint`) | Toast do primeiro toque. Vence o catálogo. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma do toast padrão. Inglês para `en`/`en-*`, pt-BR para o resto. |
| `timeoutMs` | `number` | `2000` | Janela, em ms, para o segundo toque. |
| `enabled` | `boolean` | `true` | Se o preset está ativo. |

!!! warning "Só na tela raiz"
    Ligado numa tela interna, o preset engole a navegação normal de voltar. Use
    `enabled` para ativá-lo só quando a tela é a raiz da pilha.

!!! tip "Mensagem traduzida"
    O padrão está em português. Num app com i18n, passe `message` com o texto traduzido.

## Recapitulando

- `/android` traz o Material You (`useMaterialYouThemeOverrides`, `useMaterialYouColors`,
  `materialColorsToThemeOverrides`), controles Compose (`MaterialDatePicker`,
  `MaterialChipGroup`), o `MaterialFloatingActionButton`, snackbar e toast, e os hooks do
  botão voltar.
- Instale `@expo/ui`.
- Fora do Android: erro em dev, `null`/valor inerte em produção. Hooks vão em arquivos
  `.android.tsx`; veja o [Contrato de plataforma](../advanced/platform-contract.md).
- Os controles mantêm a API do web (valores em string, `onChange`/`onValueChange` com o
  valor), com extras do Android como `is24Hour` e `placeholder`.
- O equivalente do iOS está em [iOS (`/ios`)](ios.md).
