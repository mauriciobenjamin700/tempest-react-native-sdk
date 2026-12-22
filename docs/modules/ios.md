# iOS (`/ios`)

`tempest-react-native-sdk/ios` reúne o que **só existe, ou só existe com fidelidade, no
iOS**: controles SwiftUI de verdade (via `@expo/ui`), o sheet nativo com detents, o Liquid
Glass do iOS 26, SF Symbols tipados e os haptics do iOS. 🍎

Cada componente daqui tem um irmão multiplataforma em `/ui` (`DatePicker`, `Select`,
`Switch`, `ContextMenu`, `BottomSheet`, `Card`). Use `/ios` quando você quer o **visual e o
comportamento do sistema** no iPhone, e `/ui` quando a mesma tela precisa ficar igual em
Android, iOS e web.

```tsx
import { DatePicker, GlassSurface, SFSymbol, triggerHaptic } from 'tempest-react-native-sdk/ios';
```

## Instalação

O subpath usa quatro peers opcionais:

```bash
npx expo install @expo/ui expo-glass-effect expo-haptics expo-symbols
```

| Peer | Usado por |
| --- | --- |
| `@expo/ui` | `DatePicker`, `Select`, `Switch`, `ContextMenu`, `NativeSheet` |
| `expo-glass-effect` | `GlassSurface`, `useLiquidGlass`, `canRenderLiquidGlass` |
| `expo-haptics` | `triggerHaptic` |
| `expo-symbols` | `SFSymbol` |

!!! warning "Instale as quatro, mesmo usando só uma"
    O entry `/ios` importa todos os módulos de uma vez, e o Metro empacota o mesmo código
    para todas as plataformas. Sem uma das peers o bundle quebra, inclusive no Android.

!!! info "Development build"
    `@expo/ui` e `expo-glass-effect` têm código nativo. No Expo Go eles só funcionam se
    vierem embutidos na versão do Expo Go instalada; o caminho seguro é um development build
    (`npx expo run:ios` ou `eas build --profile development`). Sem Mac, veja
    [iOS sem Mac](../advanced/ios-without-mac.md).

## O contrato de plataforma

Toda API deste subpath segue a mesma regra, descrita em
[Contrato de plataforma](../advanced/platform-contract.md):

- no **iOS**, funciona;
- em **outra plataforma, em desenvolvimento** (`__DEV__`), lança um `Error` com o nome do
  componente e a dica de onde guardar a chamada;
- em **outra plataforma, em produção**, o componente renderiza `null`. O app não cai.

A exceção é o `triggerHaptic`: fora do iOS ele não faz nada **também em desenvolvimento**,
para que um `onPress` compartilhado possa chamá-lo sem `Platform.OS`.

Guarde o uso com `Platform.OS` ou com arquivos `.ios.tsx`:

```tsx title="src/components/DueDateField.tsx"
import { useState } from 'react';
import { Platform } from 'react-native';

import { DatePicker } from 'tempest-react-native-sdk/ios';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function DueDateField() {
  const [date, setDate] = useState('');

  return Platform.OS === 'ios' ? (
    <DatePicker label="Prazo" value={date} onChange={setDate} />
  ) : (
    <ThemedText>Use o DatePicker de /ui</ThemedText>
  );
}
```

!!! tip "Importar não é renderizar"
    Importar `/ios` num arquivo que também roda no Android é permitido. O erro só acontece
    quando a API é **usada** na plataforma errada. O tutorial mostra os dois jeitos de
    guardar em [APIs de plataforma](../tutorial/platform-apis.md).

Todos os componentes seguem o tema do `AppProviders`: claro/escuro e os tokens de cor
(`ThemeColor`) e de raio (`ThemeRadius`).

### `assertIOSPlatform`

A mesma checagem do `assertAndroidPlatform` de `/android`, para os seus hooks e funções
só-iOS:

```tsx title="src/hooks/useIOSOnlyThing.ts"
import { assertIOSPlatform } from 'tempest-react-native-sdk/ios';

export function useIOSOnlyThing(): boolean {
  return assertIOSPlatform('useIOSOnlyThing');
}
```

`assertIOSPlatform(symbol: string): boolean` devolve `true` no iOS, lança um `Error` em
`__DEV__` nas outras plataformas e devolve `false` em produção.

## `GlassSurface`

Um contêiner desenhado em **Liquid Glass** do iOS 26 (`expo-glass-effect`), seguindo o modo
claro/escuro do tema.

```tsx title="src/components/NowPlayingBar.tsx"
import { GlassSurface } from 'tempest-react-native-sdk/ios';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function NowPlayingBar() {
  return (
    <GlassSurface variant="regular" tint="primary" interactive radius="xl" style={{ padding: 16 }}>
      <ThemedText type="smallBold">Tocando agora</ThemedText>
      <ThemedText type="caption">Liquid Glass no iOS 26, superfície opaca antes disso</ThemedText>
    </GlassSurface>
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | Conteúdo sobre o vidro. |
| `variant` | `'regular' \| 'clear'` | `'regular'` | `regular` desfoca mais; `clear` é quase transparente. |
| `tint` | `ThemeColor` | — | Token do tema que tinge o vidro. |
| `interactive` | `boolean` | `false` | O vidro reage ao toque (escala e brilho), como os botões do iOS. |
| `radius` | `keyof ThemeRadius` | `'lg'` | Token de raio dos cantos. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |
| `testID` | `string` | — | ID para testes. |

O componente cai para uma **superfície opaca do tema** (fundo `surface`, borda fina
`border`) quando o vidro não pode ou não deve ser desenhado:

- iOS anterior ao 26;
- builds sem a API de vidro (alguns betas do iOS 26, Xcode antigo,
  `UIDesignRequiresCompatibility` no `Info.plist`);
- o usuário ligou **Reduzir transparência** nos ajustes de acessibilidade.

!!! warning "Nunca use `opacity` abaixo de `1`"
    O vidro da Apple para de ser desenhado com opacidade baixa. Isso vale para o
    `GlassSurface` **e para qualquer pai dele**. Para esmaecer, anime outra coisa (escala,
    posição) ou troque o conteúdo.

!!! info "Diferença do web"
    Não existe `GlassSurface` no `tempest-react-sdk`: Liquid Glass é um material do iOS 26.
    No Android e na web, use um `Card` de `/ui`.

### `useLiquidGlass` e `canRenderLiquidGlass`

Para decidir sozinho entre vidro e outra coisa:

```tsx title="src/components/GlassBadge.tsx"
import { View } from 'react-native';

import { canRenderLiquidGlass, useLiquidGlass } from 'tempest-react-native-sdk/ios';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function GlassBadge() {
  const glass = useLiquidGlass();

  return (
    <View style={{ gap: 8 }}>
      <ThemedText>{glass ? 'Desenhando Liquid Glass' : 'Usando a superfície opaca'}</ThemedText>
      <ThemedText type="caption">Aparelho suporta: {String(canRenderLiquidGlass())}</ThemedText>
    </View>
  );
}
```

| Função | Retorna | Descrição |
| --- | --- | --- |
| `canRenderLiquidGlass()` | `boolean` | `true` no iOS 26+ com a API de vidro presente. Junta as duas checagens do `expo-glass-effect` (`isLiquidGlassAvailable()` e `isGlassEffectAPIAvailable()`); usar só uma delas faz o `GlassView` travar em alguns betas. Função comum, pode ser chamada fora de componente. |
| `useLiquidGlass()` | `boolean` | `canRenderLiquidGlass()` **e** Reduzir transparência desligado. Acompanha mudanças desse ajuste enquanto a tela está aberta. É o que o `GlassSurface` usa. |

!!! tip "Prefira o hook"
    `canRenderLiquidGlass()` ignora a acessibilidade. Para decidir o que **desenhar**, use
    `useLiquidGlass()`; deixe a função para logs, telemetria e lógica fora do React.

Essas duas não lançam erro fora do iOS: simplesmente retornam `false`.

## `SFSymbol`

Um ícone SF Symbol (`expo-symbols`) tingido com tokens do tema, então segue o claro/escuro
como os outros ícones do SDK. O nome é **tipado**: um erro de digitação não compila.

```tsx title="src/components/FavoriteIcon.tsx"
import { View } from 'react-native';

import { SFSymbol } from 'tempest-react-native-sdk/ios';

export function FavoriteIcon() {
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <SFSymbol name="heart.fill" color="danger" size={28} accessibilityLabel="Favorito" />
      <SFSymbol name="cloud.sun.rain.fill" type="multicolor" size={28} />
      <SFSymbol
        name="person.crop.circle.badge.plus"
        type="palette"
        paletteColors={['primary', 'textSecondary']}
        weight="semibold"
      />
      <SFSymbol name="bell" animationSpec={{ effect: { type: 'bounce' } }} />
    </View>
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `name` | `SFSymbol` (de `expo-symbols`) | — | Nome do símbolo, ex.: `heart.fill`. Obrigatório. |
| `size` | `number` | `24` | Largura e altura em pontos. |
| `color` | `ThemeColor` | `'text'` | Token usado como tinta. Ignorado com `type="multicolor"` ou com `palette` e 2+ `paletteColors`. |
| `type` | `SymbolType` | `'monochrome'` | Modo de renderização: `monochrome`, `hierarchical`, `palette`, `multicolor`. |
| `paletteColors` | `ThemeColor[]` | — | Cores do modo `palette`, da camada externa para dentro. Precisa de pelo menos duas; com menos, vale `color`. |
| `weight` | `SymbolWeight` | — | Peso do traço (`ultraLight` … `black`). |
| `scale` | `SymbolScale` | — | Escala (`small`, `medium`, `large`). |
| `animationSpec` | `AnimationSpec` | — | Efeito do símbolo (`bounce`, `pulse`, `scale`). |
| `fallback` | `ReactNode` | — | Renderizado quando o `expo-symbols` não recebe nome. |
| `accessibilityLabel` | `string` | — | Lido pelo VoiceOver. Sem ele, o ícone é decorativo e fica escondido das tecnologias assistivas. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da view. |

!!! warning "Símbolo novo em iOS antigo fica em branco"
    Um símbolo que só existe numa versão do iOS mais nova que a do aparelho aparece vazio,
    sem erro. Confira a versão mínima no app SF Symbols da Apple.

!!! info "Diferença do web"
    Segue o `Icon` do web onde dá (`name`, `size`, `fallback`). `strokeWidth` vira `weight`,
    e `normalize`/`icon` não se aplicam porque os nomes de SF Symbols são um conjunto
    fechado. SF Symbols são licenciados só para plataformas Apple: no Android e na web use
    o `Icon` de [`/icons`](icons.md).

## `triggerHaptic` e `HAPTIC_PRESETS`

Toca um haptic do iOS pelo `expo-haptics`, com nomes que dizem **o que aconteceu**, não
**quão forte vibrar** (como o Human Interface Guidelines da Apple).

```tsx title="src/components/SaveButton.tsx"
import { triggerHaptic } from 'tempest-react-native-sdk/ios';
import { Button } from 'tempest-react-native-sdk/ui';

export function SaveButton() {
  async function save() {
    try {
      await Promise.resolve();
      await triggerHaptic('success');
    } catch {
      await triggerHaptic('error');
    }
  }

  return <Button label="Salvar" onPress={() => void save()} />;
}
```

`triggerHaptic(preset?: HapticPreset): Promise<void>`. O padrão é `'selection'`.

| Preset | Quando usar |
| --- | --- |
| `selection` | Um valor mudou: tique de picker, controle segmentado, passo de slider. |
| `success` | Uma tarefa terminou: formulário enviado, pagamento confirmado. |
| `warning` | Uma tarefa pede atenção: dica de validação, perto de um limite. |
| `error` | Uma tarefa falhou: PIN errado, pedido recusado. |
| `light` | Um elemento pequeno encaixou: toggle, fim de um arrasto curto. |
| `medium` | Um elemento padrão encaixou: card solto, detent de sheet. |
| `heavy` | Um elemento grande pousou: fim de transição de tela cheia. |
| `soft` | Impacto amortecido: soltar o pull-to-refresh. |
| `rigid` | Impacto firme e preciso: parada dura num limite. |

`HAPTIC_PRESETS` é esse mesmo mapa (`Record<HapticPreset, string>`, com as descrições em
inglês). Serve para montar um seletor de presets, documentação ou testes:

```tsx title="src/screens/HapticCatalog.tsx"
import { View } from 'react-native';

import { HAPTIC_PRESETS, triggerHaptic, type HapticPreset } from 'tempest-react-native-sdk/ios';
import { Button } from 'tempest-react-native-sdk/ui';

export function HapticCatalog() {
  const presets = Object.keys(HAPTIC_PRESETS) as HapticPreset[];

  return (
    <View style={{ gap: 8 }}>
      {presets.map((preset) => (
        <Button
          key={preset}
          size="sm"
          variant="secondary"
          label={`${preset}: ${HAPTIC_PRESETS[preset]}`}
          onPress={() => void triggerHaptic(preset)}
        />
      ))}
    </View>
  );
}
```

!!! tip "Nunca rejeita"
    O iOS pula haptics em silêncio no Modo de Pouca Energia, com o Taptic Engine desligado,
    ou com a câmera ou o ditado ativos. `triggerHaptic` engole qualquer falha: o haptic nunca
    quebra a ação que o disparou, e você não precisa de `try/catch` em volta dele.

!!! info "Fora do iOS"
    Fora do iOS, `triggerHaptic` resolve sem fazer nada, em desenvolvimento e em produção,
    então pode ficar num handler compartilhado. No Android os haptics usam outras
    constantes (`performAndroidHapticsAsync` do `expo-haptics`), que não têm equivalente aqui.

## `Switch`

O `Toggle` do SwiftUI (`@expo/ui`): o visual real do UISwitch, com haptics e o
comportamento do VoiceOver, e a API do `Switch` do web.

```tsx title="src/screens/NotificationsToggle.tsx"
import { useState } from 'react';
import { View } from 'react-native';

import { Switch } from 'tempest-react-native-sdk/ios';

export function NotificationsToggle() {
  const [enabled, setEnabled] = useState(true);

  return (
    <View style={{ gap: 12 }}>
      <Switch label="Notificações" checked={enabled} onChange={setEnabled} />
      <Switch label="Modo avião" defaultChecked={false} disabled />
    </View>
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `label` | `ReactNode` | — | Rótulo desenhado pelo SwiftUI. Um nó é achatado para o texto dele. |
| `checked` | `boolean` | — | Valor controlado. |
| `defaultChecked` | `boolean` | `false` | Valor inicial no modo não controlado. |
| `onChange` | `(checked: boolean) => void` | — | Recebe o próximo valor. |
| `disabled` | `boolean` | `false` | Desabilita o toggle. |
| `accessibilityLabel` | `string` | — | Nome para o VoiceOver quando o rótulo visível não basta. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da linha. |

!!! info "Diferença do web"
    `onChange` recebe o booleano, não um `ChangeEvent`. `className`/`wrapperClassName` viram
    `style`; `name`, `value` e `ref` não existem.

## `Select`

O `Picker` do SwiftUI (`@expo/ui`) com a API do `Select` do web, controlado ou não.

```tsx title="src/screens/SizeField.tsx"
import { useState } from 'react';
import { View } from 'react-native';

import { Select, type SelectOption } from 'tempest-react-native-sdk/ios';

const SIZES: SelectOption[] = [
  { value: 'p', label: 'Pequeno' },
  { value: 'm', label: 'Médio' },
  { value: 'g', label: 'Grande', disabled: true },
];

export function SizeField() {
  const [size, setSize] = useState<string | number>('');

  return (
    <View style={{ gap: 16 }}>
      <Select
        label="Tamanho"
        placeholder="Escolha um tamanho"
        options={SIZES}
        value={size}
        onChange={setSize}
        helperText="O grande está esgotado"
      />
      <Select label="Tamanho" options={SIZES} defaultValue="m" presentation="segmented" />
    </View>
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `options` | `SelectOption[]` | — | `{ value: string \| number; label: string; disabled?: boolean }`. |
| `value` | `string \| number` | — | Valor controlado. `''` é "nada escolhido". |
| `defaultValue` | `string \| number` | `''` | Valor inicial no modo não controlado. |
| `onChange` | `(value: string \| number) => void` | — | Recebe o valor da opção escolhida. |
| `label` | `string` | — | Rótulo acima do campo (também vira o nome de acessibilidade). |
| `helperText` | `string` | — | Texto de ajuda abaixo. |
| `error` | `string` | — | Mensagem de erro abaixo. |
| `placeholder` | `string` | — | Entrada mostrada enquanto o valor é `''`. |
| `clearable` | `boolean` | `false` | Mantém o placeholder selecionável para voltar a `''`. |
| `disabled` | `boolean` | `false` | Desabilita o campo. |
| `presentation` | `'menu' \| 'segmented' \| 'wheel' \| 'inline'` | `'menu'` | Estilo do SwiftUI (`pickerStyle`). Extra do iOS. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do campo. |

O placeholder segue as regras do web: é uma entrada com valor `''` que aparece enquanto
nada foi escolhido e, sem `clearable`, some depois que uma opção real é escolhida. Uma opção
`disabled` não pode ser escolhida: o picker volta ao valor anterior.

!!! info "Diferença do web"
    `onChange` recebe o valor, não um `ChangeEvent`. As opções vêm só de `options` (nada de
    `<option>` como filho). `variant`, `caretIcon`, `className` e `wrapperClassName` não têm
    equivalente no SwiftUI.

## `DatePicker`

O seletor de data/hora do SwiftUI (`@expo/ui`) com a API do `DatePicker` do web: o `value`
é uma **string controlada no formato do `<input type={mode}>`**, então o mesmo estado de
formulário serve para o web e para este componente.

```tsx title="src/screens/AppointmentField.tsx"
import { useState } from 'react';
import { View } from 'react-native';

import { DatePicker } from 'tempest-react-native-sdk/ios';

export function AppointmentField() {
  const [day, setDay] = useState('');
  const [time, setTime] = useState('09:00');

  return (
    <View style={{ gap: 16 }}>
      <DatePicker
        label="Data da consulta"
        value={day}
        onChange={setDay}
        min="2026-01-01"
        max="2026-12-31"
        helperText="Atendemos só em 2026"
      />
      <DatePicker label="Horário" mode="time" value={time} onChange={setTime} presentation="wheel" />
      <DatePicker
        label="Início"
        mode="datetime-local"
        value=""
        onChange={() => undefined}
        error="Escolha uma data"
      />
    </View>
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `value` | `string` | — | `YYYY-MM-DD`, `YYYY-MM-DDTHH:mm` ou `HH:mm` (conforme `mode`), ou `''`. |
| `onChange` | `(value: string) => void` | — | Recebe o valor escolhido no mesmo formato. |
| `mode` | `'date' \| 'datetime-local' \| 'time'` | `'date'` | O que o picker escolhe. |
| `label` | `string` | — | Rótulo (também vira o nome de acessibilidade). |
| `helperText` | `string` | — | Texto de ajuda. |
| `error` | `string` | — | Mensagem de erro. |
| `min` | `string` | — | Limite inferior, no formato de `value`. |
| `max` | `string` | — | Limite superior, no formato de `value`. |
| `disabled` | `boolean` | `false` | Desabilita o campo. |
| `presentation` | `'automatic' \| 'compact' \| 'graphical' \| 'wheel'` | `'automatic'` | Estilo do SwiftUI (`datePickerStyle`). `automatic` é um campo compacto que abre um calendário. Extra do iOS. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do campo. |

!!! warning "Valor vazio"
    Com `value=""` o picker mostra uma data estável (hoje, limitada a `min`/`max`) **sem**
    chamar `onChange` na montagem. Tocar nessa mesma data não dispara `onChange`, porque o
    SwiftUI não vê mudança. Se "hoje" é uma resposta válida, inicialize o estado com a data
    de hoje ou ofereça um botão "Hoje".

Limites invertidos (`min > max`) são ignorados os dois. Valores malformados ou impossíveis
(`2026-02-31`, `24:00`) contam como vazios.

!!! info "Diferença do web"
    Não há `mode="month"`: o SwiftUI não tem picker só de mês. `className`/`wrapperClassName`
    viram `style`, e atributos de `<input>` (`name`, `ref`, `required`) não existem.

## `ContextMenu`

O menu nativo do iOS (`@expo/ui`) sobre qualquer elemento React Native, com a API do
`ContextMenu` do web. O toque longo mostra o menu de contexto do sistema com a prévia
"levantada"; `trigger="click"` abre um menu suspenso com um toque (o caso do botão `⋯`).

```tsx title="src/components/MessageRow.tsx"
import { View } from 'react-native';

import { ContextMenu, type ContextMenuItem } from 'tempest-react-native-sdk/ios';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function MessageRow() {
  const items: ContextMenuItem[] = [
    { label: 'Responder', systemImage: 'arrowshape.turn.up.left', onSelect: () => undefined },
    { label: 'Copiar', systemImage: 'doc.on.doc', onSelect: () => undefined },
    { separator: true },
    { label: 'Apagar', systemImage: 'trash', danger: true, onSelect: () => undefined },
  ];

  return (
    <ContextMenu items={items}>
      <View style={{ padding: 16 }}>
        <ThemedText>Segure para ver as ações</ThemedText>
      </View>
    </ContextMenu>
  );
}
```

Com um toque:

```tsx title="src/components/MoreButton.tsx"
import { Text } from 'react-native';

import { ContextMenu } from 'tempest-react-native-sdk/ios';

export function MoreButton() {
  return (
    <ContextMenu
      trigger="click"
      items={[
        { label: 'Editar', onSelect: () => undefined },
        { label: 'Arquivar', disabled: true },
      ]}>
      <Text>⋯</Text>
    </ContextMenu>
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `items` | `ContextMenuItem[]` | — | Entradas do menu (abaixo). |
| `children` | `ReactElement` | — | O elemento que abre o menu. **Um único elemento.** |
| `trigger` | `'contextmenu' \| 'click' \| 'both'` | `'contextmenu'` | `contextmenu` é o toque longo; `click`, um toque. `both` se comporta como `click`, porque o toque já revela o mesmo menu. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

`ContextMenuItem` é `{ separator: true }` ou:

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `label` | `string` | Texto da linha. |
| `onSelect` | `() => void` | Chamado ao escolher. |
| `disabled` | `boolean` | Linha desabilitada. |
| `danger` | `boolean` | Vira o papel `destructive` do SwiftUI (texto vermelho, como as exclusões no iOS). |
| `systemImage` | `SFSymbol` | SF Symbol antes do texto, ex.: `trash`. Extra do iOS. |

!!! info "Diferença do web"
    O `label` das entradas é `string` (linhas de menu do SwiftUI só têm texto). `children`
    precisa ser um único elemento, porque o SwiftUI hospeda uma view React Native.
    `longPressDelay` e `viewportMargin` não existem: o iOS controla o tempo do gesto e o
    posicionamento do menu.

## `NativeSheet`

O sheet nativo do iOS (`.sheet` do SwiftUI pelo `BottomSheet` do `@expo/ui`), com detents,
o grabber do sistema, arrastar para fechar e a física de mola nativa. Os filhos são views
React Native comuns. A API segue a do `BottomSheet` de `/ui`.

```tsx title="src/screens/FiltersSheet.tsx"
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { NativeSheet, type NativeSheetDetent } from 'tempest-react-native-sdk/ios';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

const DETENTS: NativeSheetDetent[] = [{ fraction: 0.3 }, 'medium', 'large'];

export function FiltersSheet() {
  const [open, setOpen] = useState(false);
  const [detent, setDetent] = useState<NativeSheetDetent>('medium');

  return (
    <View>
      <Button label="Filtros" onPress={() => setOpen(true)} />
      <NativeSheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Filtros"
        subtitle="Refine a lista"
        headerRight={<Button size="sm" variant="ghost" label="Limpar" onPress={() => undefined} />}
        footer={<Button label="Aplicar" onPress={() => setOpen(false)} />}
        detents={DETENTS}
        selectedDetent={detent}
        onDetentChange={setDetent}>
        <ScrollView>
          <ThemedText>Conteúdo dos filtros</ThemedText>
        </ScrollView>
      </NativeSheet>
    </View>
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `visible` | `boolean` | — | Se o sheet está aberto. |
| `onClose` | `() => void` | — | Chamado quando o usuário fecha (arrasta para baixo, toca fora). Atualize `visible` aqui. |
| `title` | `string` | — | Título do cabeçalho. |
| `subtitle` | `string` | — | Subtítulo do cabeçalho. |
| `headerRight` | `ReactNode` | — | Ação à direita do cabeçalho. |
| `footer` | `ReactNode` | — | Rodapé abaixo do conteúdo. |
| `children` | `ReactNode` | — | Conteúdo. |
| `detents` | `NativeSheetDetent[]` | `['medium', 'large']` | Alturas onde o sheet para. Entradas inválidas são descartadas. |
| `selectedDetent` | `NativeSheetDetent` | — | Detent atual (modo controlado). Ignorado se não estiver em `detents`. |
| `onDetentChange` | `(detent: NativeSheetDetent) => void` | — | Chamado quando o usuário arrasta para outro detent. |
| `dragIndicator` | `'automatic' \| 'visible' \| 'hidden'` | `'visible'` | Visibilidade do grabber. |
| `fitToContents` | `boolean` | `false` | Ajusta a altura ao conteúdo em vez de usar `detents`. |
| `dismissible` | `boolean` | `true` | Com `false`, arrastar para fechar fica desligado. |
| `onDismissed` | `() => void` | — | Chamado depois que a animação de saída terminou e o conteúdo desmontou. |

Um `NativeSheetDetent` é:

- `'medium'`: meia altura do sistema;
- `'large'`: altura cheia do sistema;
- `{ fraction: number }`: fração da altura da tela, em `(0, 1]`;
- `{ height: number }`: altura fixa em pontos, maior que `0`.

Para uma confirmação curta, `fitToContents` dimensiona o sheet pelo conteúdo:

```tsx title="src/components/ConfirmSheet.tsx"
import { View } from 'react-native';

import { NativeSheet } from 'tempest-react-native-sdk/ios';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

export function ConfirmSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <NativeSheet visible={visible} onClose={onClose} fitToContents dismissible={false} dragIndicator="hidden">
      <View style={{ padding: 24, gap: 12 }}>
        <ThemedText type="heading">Confirmar pagamento?</ThemedText>
        <Button label="Confirmar" onPress={onClose} />
      </View>
    </NativeSheet>
  );
}
```

!!! warning "Sem botão de fechar"
    Diferente do `BottomSheet` de `/ui`, não há `closeIcon`: o sheet nativo fecha por gesto
    ou quando o app põe `visible` em `false`. Com `dismissible={false}`, ofereça um botão
    que feche.

!!! info "Diferença do `BottomSheet`"
    `maxHeight` dá lugar a `detents`, e `scrollable` não existe: coloque um `ScrollView` ou
    `FlatList` em `children` e dimensione o sheet com detents.

### Com `BottomSheet` fora do iOS

O `NativeSheet` só existe no iOS. Para a mesma tela no Android e no web, escolha com
`Platform.OS` e caia no `BottomSheet` de `/animated`, que tem a mesma forma:

```tsx
import { useState } from 'react';
import { Platform } from 'react-native';

import { BottomSheet } from 'tempest-react-native-sdk/animated';
import { NativeSheet, type NativeSheetDetent } from 'tempest-react-native-sdk/ios';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

export function DetailsSheet() {
  const [visible, setVisible] = useState(false);
  const [detent, setDetent] = useState<NativeSheetDetent>('medium');
  const close = () => setVisible(false);
  const body = <ThemedText>Detalhes do pedido</ThemedText>;

  return (
    <>
      <Button label="Detalhes" onPress={() => setVisible(true)} />
      {Platform.OS === 'ios' ? (
        <NativeSheet
          visible={visible}
          onClose={close}
          title="Pedido #42"
          detents={['medium', 'large', { fraction: 0.25 }]}
          selectedDetent={detent}
          onDetentChange={setDetent}>
          {body}
        </NativeSheet>
      ) : (
        <BottomSheet visible={visible} onClose={close} title="Pedido #42">
          {body}
        </BottomSheet>
      )}
    </>
  );
}
```

### `normalizeDetents` e `DEFAULT_NATIVE_SHEET_DETENTS`

`normalizeDetents(detents?)` é a função que o `NativeSheet` usa para limpar a prop
`detents`: descarta entradas inválidas (fração fora de `(0, 1]`, altura não positiva),
remove duplicatas mantendo a ordem e, se nada sobrar, devolve
`DEFAULT_NATIVE_SHEET_DETENTS` (`['medium', 'large']`).

```tsx
import { normalizeDetents } from 'tempest-react-native-sdk/ios';

const detents = normalizeDetents([{ fraction: 1.5 }, 'medium', 'medium', { height: 0 }]);
```

Aqui `detents` vale `['medium']`. Útil para validar uma configuração vinda de fora antes de
salvar o detent escolhido.

## Recapitulando

- `/ios` traz controles SwiftUI (`DatePicker`, `Select`, `Switch`, `ContextMenu`), o
  `NativeSheet`, o Liquid Glass (`GlassSurface`, `useLiquidGlass`), `SFSymbol` e
  `triggerHaptic`.
- Instale as quatro peers: `@expo/ui`, `expo-glass-effect`, `expo-haptics`, `expo-symbols`.
- Fora do iOS: erro em dev, `null` (ou nada) em produção. Guarde com `Platform.OS` ou
  arquivos `.ios.tsx`; veja o [Contrato de plataforma](../advanced/platform-contract.md).
- Os controles mantêm a API do web (valores em string, `onChange` com o valor), com extras
  do iOS como `presentation` e `systemImage`.
- O equivalente do Android está em [Android (`/android`)](android.md).
