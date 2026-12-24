# Ações

Componentes de **ação** são onde a pessoa dispara algo: tocar num botão, escolher num menu,
confirmar antes de apagar. A página reúne o gatilho direto (`Button`, `FloatingActionButton`,
`CopyButton`) e os botões de estado (`Toggle`, `ToggleGroup`, `SegmentedControl`). Os
menus de ações (`DropdownMenu`, `ContextMenu`) e o que cerca uma ação — painel ancorado
(`Popover`), dica (`Tooltip`) e a confirmação antes de algo destrutivo (`ConfirmDialog`) —
estão documentados em [Overlays](overlay.md).

```tsx
import { Button, CopyButton, SegmentedControl } from 'tempest-react-native-sdk/ui';
```

O `/ui` não pede peer opcional; o `CopyButton` usa `expo-clipboard`, que está entre as
[peers obrigatórias](../installation.md). Para coletar dados, veja
[Entrada de dados](inputs.md).

!!! info "Diferença do web"
    Ações recebem `onPress` (não `onClick`) e `className` vira `style`. Menus e popovers
    sempre flutuam num `Modal` transparente, então `portal` é aceito só por paridade. No
    Android, o botão voltar fecha menus, popovers e diálogos.

## `Button`

O gatilho padrão de qualquer tela: enviar um formulário, abrir um modal, navegar. O texto
vai em `label` (obrigatório), não em `children`.

```tsx
import { View } from 'react-native';
import { Button, Icon } from 'tempest-react-native-sdk/ui';

export function ButtonVariants() {
  return (
    <View style={{ gap: 8 }}>
      <Button label="Salvar" onPress={() => console.log('salvar')} />
      <Button label="Cancelar" variant="secondary" />
      <Button label="Ver mais" variant="ghost" size="sm" />
      <Button label="Excluir" variant="danger" leftIcon={<Icon name="trash" size={16} />} />
      <Button label="Próximo" rightIcon={<Icon name="chevron-right" size={16} />} fullWidth />
      <Button label="Indisponível" disabled />
    </View>
  );
}
```

As oito variantes e os cinco tamanhos do web estão aqui. `success`, `soft`, `outline` e
`link` completam `primary`, `secondary`, `ghost` e `danger`; `xs` e `xl` estendem `sm`,
`md` e `lg` para baixo e para cima:

!!! note "Contraste das variantes cheias"
    `primary`, `danger` e `success` pintam o fundo com o par sólido do tema
    (`primarySolid` / `primaryOnSolid`, `dangerSolid` / `dangerOnSolid`,
    `successSolid` / `successOnSolid`), que passa 4,5:1 (WCAG AA) no claro e no escuro, nos
    `themePresets` e em `createTheme(mode, { primary })`. No tema escuro o texto desses
    botões é o quase-preto `#1f0606`, como no web. Veja
    [Tema e tokens](../modules/theme-tokens.md#preenchimento-solido-com-texto-em-cima).

```tsx
import { View } from 'react-native';
import { useTheme } from 'tempest-react-native-sdk';
import { Button, Icon } from 'tempest-react-native-sdk/ui';

export function MoreButtons() {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      <Button label="Confirmar" variant="success" size="xs" />
      <Button label="Filtrar" variant="soft" pill />
      <Button label="Editar" variant="outline" size="xl" />
      <Button label="Ver perfil" variant="link" href="/perfil" />
      <Button
        label="Fechar"
        variant="ghost"
        iconOnly
        leftIcon={<Icon name="x" size={16} color={theme.colors.accent} />}
        onPress={() => console.log('fechar')}
      />
      <Button label="Abrir site" variant="secondary" href="https://expo.dev" />
    </View>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `label` | `string` | — | Texto do botão e nome acessível (obrigatório). |
| `variant` | `'primary' \| 'secondary' \| 'danger' \| 'success' \| 'ghost' \| 'soft' \| 'outline' \| 'link'` | `'primary'` | Peso visual; `danger` para ações destrutivas, `link` só texto e sem padding horizontal. |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'` | `'md'` | Altura e padding; `xs` usa o texto `caption`, `xl` o texto padrão. |
| `loading` | `boolean` | `false` | Spinner por cima do conteúdo, bloqueia o toque e anuncia `busy`; a largura e o nome acessível não mudam. |
| `disabled` | `boolean` | `false` | Bloqueia e esmaece; anuncia como indisponível. |
| `fullWidth` | `boolean` | `false` | Estica no eixo cruzado do pai (`alignSelf: 'stretch'`). |
| `iconOnly` | `boolean` | `false` | Quadrado só com os ícones. O `label` não aparece, mas vira o nome acessível (`aria-label`/`accessibilityLabel` têm prioridade). Em `xs` e `sm` o `hitSlop` leva o alvo de toque a 44×44 sem aumentar o desenho. |
| `pill` | `boolean` | `false` | Cantos totalmente arredondados. |
| `href` | `string` | — | Vira link (`accessibilityRole="link"`): rota do app (`/perfil`) vai por `router.push` do Expo Router; `http:`, `https:`, `mailto:`, `tel:` e `sms:` vão por `Linking.openURL`. O `onPress` roda antes e cancela com `event.preventDefault()`. Outro esquema (`javascript:`, deep link) ou URL `//host` deixa o link desabilitado. |
| `leftIcon` | `ReactNode` | — | Nó antes do texto. No React Native o ícone não herda a cor do texto: passe a cor da variante. |
| `rightIcon` | `ReactNode` | — | Nó depois do texto. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do botão. |
| ... | `PressableProps` | — | `onPress`, `onLongPress`, `testID`, `aria-*`... |

!!! info "Diferença do web"
    O texto vai em `label`, não em `children`. Com `href` não há `<a>`: o toque chama o
    Expo Router ou o `Linking`, então `target` e `rel` não existem. Deep link de outro app
    (`whatsapp:`) vai num `onPress` com `Linking.openURL`.

### Envio assíncrono sem duplo toque

`loading` bloqueia o botão enquanto a requisição roda — é o que evita dois pedidos por
toques repetidos — e mostra o spinner sem trocar o texto:

```tsx
import { useState } from 'react';
import { Button } from 'tempest-react-native-sdk/ui';

export function SaveButton() {
  const [saving, setSaving] = useState(false);
  async function save() {
    setSaving(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    } finally {
      setSaving(false);
    }
  }
  return <Button label="Salvar" loading={saving} onPress={save} />;
}
```

Com o [`/forms`](../modules/forms.md), use `form.formState.isSubmitting` no lugar do
estado local.

## `FloatingActionButton`

A ação principal da tela, flutuando num canto. Só com `icon` é redondo; com `label` vira a
pílula estendida. Por padrão fica no canto inferior direito, com `position: 'absolute'` em
relação ao pai — renderize-o como filho direto do contêiner da tela.

```tsx
import { View } from 'react-native';
import { FloatingActionButton, Icon, ThemedText } from 'tempest-react-native-sdk/ui';

export function TasksScreen() {
  return (
    <View style={{ flex: 1 }}>
      <ThemedText>Lista de tarefas</ThemedText>
      <FloatingActionButton
        icon={<Icon name="plus" size={24} />}
        aria-label="Nova tarefa"
        onPress={() => console.log('nova')}
      />
    </View>
  );
}
```

```tsx
import { FloatingActionButton } from 'tempest-react-native-sdk/ui';

export function ExtendedFab() {
  return (
    <FloatingActionButton
      icon="+"
      label="Novo pedido"
      position="none"
      variant="surface"
      size="lg"
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `icon` | `ReactNode` | — | Ícone (obrigatório). String ou emoji viram `Text`. |
| `label` | `ReactNode` | — | Presente → FAB estendido com texto. |
| `position` | `'bottom-right' \| 'bottom-left' \| 'none'` | `'bottom-right'` | Canto, ou `'none'` para inline. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Tamanho. |
| `variant` | `'primary' \| 'surface'` | `'primary'` | Cor de destaque ou de superfície. |
| ... | `PressableProps` | — | `onPress`, `disabled`, `aria-label`... |

!!! warning "FAB só com ícone precisa de nome"
    Sem `label`, o botão não tem texto para o leitor de tela. Passe sempre `aria-label`
    (ou `accessibilityLabel`) descrevendo a ação. O nome é o `aria-label`, senão o
    `accessibilityLabel`, senão o texto do `label`; sem nenhum deles, o FAB avisa com um
    `console.warn` (uma vez por montagem, só em desenvolvimento).

!!! tip "Variante Material no Android"
    `tempest-react-native-sdk/android` tem o `MaterialFloatingActionButton` (Material 3 via
    Jetpack Compose). O tutorial [APIs de plataforma](../tutorial/platform-apis.md) mostra
    como usar o FAB no Android e um botão comum no resto.

## `CopyButton`

Copia um texto para a área de transferência (`expo-clipboard`) e mostra "copiado" por
`timeout` milissegundos.

```tsx
import { View } from 'react-native';
import { CopyButton } from 'tempest-react-native-sdk/ui';

export function PixKey() {
  return (
    <View style={{ gap: 8 }}>
      <CopyButton value="00020126580014br.gov.bcb.pix" locale="pt-BR" />
      <CopyButton value="ABC-123" timeout={3000} onCopied={() => console.log('copiado')}>
        Copiar cupom
      </CopyButton>
    </View>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` | `string` | — | Texto escrito na área de transferência. |
| `timeout` | `number` | `2000` | Tempo (ms) do estado "copiado". |
| `children` | `ReactNode` | `'Copy'`/`'Copied'` | Rótulo fixo nos dois estados; sem ele, o texto alterna. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma do rótulo padrão (`tempest.copyButton.copy` / `.copied`: "Copiar"/"Copiado", "Copy"/"Copied"). |
| `onCopied` | `() => void` | — | Chamado depois de uma escrita bem-sucedida. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do botão. |

Aceita também as `PressableProps` (menos `children` e `style`).

!!! warning "Diferença do web: o default é PT-BR"
    Sem `locale` e sem `children`, o rótulo segue o `I18nProvider` (o catálogo pode trocar
    `tempest.copyButton.copy` / `.copied`) e, sem provider, é "Copiar". No web, sem
    provider, ele diz "Copy". Até a versão anterior o nativo também começava em `'en'`:
    passe `locale="en"` para manter o texto em inglês.

!!! info "Falha silenciosa"
    Se a escrita falhar (no web, fora de contexto seguro ou sem permissão), o botão
    simplesmente não entra no estado "copiado" e `onCopied` não é chamado. O timer é limpo
    no desmonte.

## `Toggle`

Um botão de dois estados, como uma checkbox com cara de botão. Controlado (`pressed` +
`onPressedChange`) ou não controlado (`defaultPressed`).

```tsx
import { useState } from 'react';
import { Toggle } from 'tempest-react-native-sdk/ui';

export function BoldToggle() {
  const [bold, setBold] = useState(false);
  return (
    <Toggle pressed={bold} onPressedChange={setBold} aria-label="Negrito" variant="outline">
      B
    </Toggle>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `pressed` / `defaultPressed` | `boolean` | — / `false` | Controlado / não controlado. |
| `onPressedChange` | `(pressed: boolean) => void` | — | Próximo estado. |
| `variant` | `'default' \| 'outline'` | `'default'` | Estilo. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Tamanho. |
| `disabled` | `boolean` | `false` | Bloqueia e esmaece. |
| `children` | `ReactNode` | — | Conteúdo; texto vira `Text` com o tema. |

Anunciado como botão de alternância no nativo e com `aria-pressed` no web. Chamar
`event.preventDefault()` dentro de `onPress` cancela a troca.

## `ToggleGroup` / `ToggleGroupItem`

Um conjunto de toggles que dividem a seleção. Em `type="single"` o valor é uma `string`
(`''` quando nada está escolhido); em `type="multiple"`, um `string[]`.

```tsx
import { useState } from 'react';
import { ToggleGroup, ToggleGroupItem } from 'tempest-react-native-sdk/ui';

export function AlignGroup() {
  const [align, setAlign] = useState<string | string[]>('left');
  return (
    <ToggleGroup type="single" value={align} onValueChange={setAlign} aria-label="Alinhamento">
      <ToggleGroupItem value="left">Esquerda</ToggleGroupItem>
      <ToggleGroupItem value="center">Centro</ToggleGroupItem>
      <ToggleGroupItem value="right">Direita</ToggleGroupItem>
    </ToggleGroup>
  );
}
```

```tsx
import { ToggleGroup, ToggleGroupItem } from 'tempest-react-native-sdk/ui';

export function WeekdaysGroup() {
  return (
    <ToggleGroup type="multiple" defaultValue={['mon', 'wed']}>
      <ToggleGroupItem value="mon">Seg</ToggleGroupItem>
      <ToggleGroupItem value="wed">Qua</ToggleGroupItem>
      <ToggleGroupItem value="fri">Sex</ToggleGroupItem>
    </ToggleGroup>
  );
}
```

| Prop (`ToggleGroup`) | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `type` | `'single' \| 'multiple'` | `'single'` | Modo de seleção. |
| `value` / `defaultValue` | `string \| string[]` | — | Controlado / não controlado. |
| `onValueChange` | `(value: string \| string[]) => void` | — | Próximo valor. |
| `disabled` | `boolean` | `false` | Desabilita todos os itens (adição do nativo). |

| Prop (`ToggleGroupItem`) | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` | `string` | — | Identifica o item (obrigatório). |
| `disabled` | `boolean` | `false` | Desabilita este item. |
| `children` | `ReactNode` | — | Conteúdo. |

!!! tip "Tipando o `onValueChange`"
    O callback recebe `string | string[]` nos dois modos. No modo `single`, guarde o estado
    como `string | string[]` (como acima) ou converta com `String(value)`.

!!! tip "Chips Material no Android"
    O `MaterialChipGroup` de `tempest-react-native-sdk/android` é a versão Material 3 do
    `ToggleGroup`, com a mesma ideia de `type`, `value` e `onValueChange`, mas recebendo
    `options` em vez de filhos.

## `SegmentedControl`

Troca entre visões da mesma tela (lista, quadro, agenda) — o "segmented control" do iOS,
numa faixa horizontal de opções mutuamente exclusivas. Também serve como barra inferior do
`AppShell`. É genérico no tipo do valor (`T extends string`), então o TypeScript estreita
`value` e `onChange` para as suas opções.

```tsx
import { useState } from 'react';
import { SegmentedControl } from 'tempest-react-native-sdk/ui';

type View3 = 'list' | 'board' | 'calendar';

export function ViewSwitcher() {
  const [view, setView] = useState<View3>('list');
  return (
    <SegmentedControl<View3>
      aria-label="Visualização"
      value={view}
      onChange={setView}
      options={[
        { value: 'list', label: 'Lista' },
        { value: 'board', label: 'Quadro' },
        { value: 'calendar', label: 'Agenda', disabled: true },
      ]}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `options` | `SegmentedControlOption<T>[]` | — | Segmentos: `{ value: T; label: string; icon?: ReactNode; disabled?: boolean }`. |
| `value` | `T` | — | Segmento ativo (controlado). |
| `onChange` | `(value: T) => void` | — | Ao tocar num segmento. |
| `aria-label` | `string` | — | Nome acessível do grupo. |
| `disabled` | `boolean` | `false` | Desabilita o controle inteiro. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

Exposto como `tablist` nomeado por `aria-label`, com cada segmento como `tab` e os estados
`selected` e `disabled`. Um segmento com `disabled: true` fica esmaecido e ignora o toque;
os outros seguem ativos.

!!! info "Diferença do web"
    Mesma API do `SegmentedControl` do web, com `label` só `string` (é o nome da aba),
    `disabled` no controle inteiro a mais e sem `size`/`fullWidth`. No iOS, o `Select` de
    `/ios` com `presentation="segmented"` dá o controle segmentado do sistema.

## Menus, `Popover`, `Tooltip` e `ConfirmDialog`

O que flutua por cima da tela ao redor de uma ação mora em [Overlays](overlay.md), com a
referência completa de cada um:

- [`DropdownMenu`](overlay.md#dropdownmenu) — ações secundárias ancoradas a um gatilho (o "⋯").
- [`ContextMenu`](overlay.md#contextmenu) — menu no ponto do toque longo (ou clique direito no web).
- [`Popover`](overlay.md#popover) — painel com conteúdo livre ancorado a um gatilho.
- [`Tooltip`](overlay.md#tooltip) — dica curta, nunca crítica.
- [`ConfirmDialog`](overlay.md#confirmdialog) — confirmação antes de uma ação destrutiva.

## Fora do `/ui`

| Do web | No nativo |
| --- | --- |
| `ShareButton`, `ShareActions` | `tempest-react-native-sdk/media` (folha de compartilhamento do sistema). |
| `InstallButton`, `InstallBanner`, `PostInstallPrompt` | Não se aplicam: o app nativo vem da loja. |
| `ButtonSlot` | Não existe: use `Pressable` com os estilos do tema. |

## Recapitulando

| Componente | Use para | Gatilho |
| --- | --- | --- |
| `Button` | Ação primária ou secundária | toque |
| `FloatingActionButton` | Ação principal flutuante | toque |
| `CopyButton` | Copiar um texto | toque |
| `Toggle` | Liga/desliga com cara de botão | toque |
| `ToggleGroup` | Uma ou várias opções em botões | toque |
| `SegmentedControl` | Trocar a visão da tela | toque |
| `DropdownMenu` | Ações secundárias de um item | toque no gatilho |
| `ContextMenu` | Ações sobre um item sem botão visível | toque longo |
| `Popover` | Painel com conteúdo livre | toque no gatilho |
| `Tooltip` | Dica não crítica | toque longo / hover |
| `ConfirmDialog` | Confirmar antes de executar | — |

Pontos-chave:

- `loading` no `Button` bloqueia o toque durante o envio e evita pedido duplicado.
- `Button` só com ícone (`iconOnly`) usa o `label` como nome acessível.
- FAB e `Toggle` só com ícone precisam de `aria-label`.
- Ação destrutiva passa por `ConfirmDialog` com `variant="danger"`.
- Tooltip não carrega informação crítica.

Relacionados: [Entrada de dados](inputs.md) · [Formulários (`/forms`)](../modules/forms.md) ·
[APIs de plataforma](../tutorial/platform-apis.md).
