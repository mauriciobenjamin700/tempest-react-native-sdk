# Ações

Componentes de **ação** são onde a pessoa dispara algo: tocar num botão, escolher num menu,
confirmar antes de apagar. A página reúne o gatilho direto (`Button`, `FloatingActionButton`,
`CopyButton`), os botões de estado (`Toggle`, `ToggleGroup`, `SegmentedControl`), os menus
de ações (`DropdownMenu`, `ContextMenu`) e o que cerca uma ação: painel ancorado
(`Popover`), dica (`Tooltip`) e a confirmação antes de algo destrutivo (`ConfirmDialog`).

```tsx
import { Button, ConfirmDialog, DropdownMenu } from 'tempest-react-native-sdk/ui';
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
      <Button label="Nova tarefa" leftIcon={<Icon name="plus" size={16} />} size="lg" />
      <Button label="Indisponível" disabled />
    </View>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `label` | `string` | — | Texto do botão e nome acessível (obrigatório). |
| `variant` | `'primary' \| 'secondary' \| 'ghost'` | `'primary'` | Peso visual. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Altura e padding. |
| `leftIcon` | `ReactNode` | — | Ícone antes do texto. |
| `disabled` | `boolean` | `false` | Bloqueia e esmaece; anuncia como indisponível. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do botão. |
| ... | `PressableProps` | — | `onPress`, `onLongPress`, `testID`, `aria-*`... |

!!! info "Diferença do web"
    O `Button` nativo é menor que o do web: tem só três variantes e três tamanhos, e não tem
    `loading`, `rightIcon`, `fullWidth`, `iconOnly`, `pill`, `href` nem as variantes
    `danger`/`success`/`outline`/`link`. Para navegar, chame `router.push` no `onPress`;
    para largura total, `style={{ alignSelf: 'stretch' }}`.

### Envio assíncrono sem duplo toque

Sem `loading`, desabilite o botão você mesmo enquanto a requisição roda — é o que evita
dois pedidos por toques repetidos:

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
  return (
    <Button
      label={saving ? 'Salvando...' : 'Salvar'}
      disabled={saving}
      aria-busy={saving || undefined}
      onPress={save}
    />
  );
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
    (ou `accessibilityLabel`) descrevendo a ação.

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
| `value` | `string` | — | Texto copiado (obrigatório). |
| `timeout` | `number` | `2000` | Quanto tempo o estado "copiado" dura, em ms. |
| `children` | `ReactNode` | rótulo do `locale` | Rótulo próprio, nos dois estados. |
| `locale` | `'pt-BR' \| 'en'` | `'en'` | Língua do rótulo padrão (`Copiar`/`Copiado` ou `Copy`/`Copied`). |
| `onCopied` | `() => void` | — | Depois de uma cópia bem-sucedida. |

!!! warning "O default é inglês"
    Sem `children`, o rótulo padrão é `Copy`, mesmo com um `I18nProvider` em português.
    Passe `locale="pt-BR"` num app em português.

!!! info "Falha silenciosa"
    Se a escrita falhar (no web, fora de contexto seguro ou sem permissão), o botão
    simplesmente não entra no estado "copiado" e `onCopied` não é chamado.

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

Troca entre visões da mesma tela (lista, quadro, agenda). É genérico no tipo do valor, então
o TypeScript confere as opções.

```tsx
import { useState } from 'react';
import { SegmentedControl } from 'tempest-react-native-sdk/ui';

type View3 = 'list' | 'board' | 'calendar';

export function ViewSwitcher() {
  const [view, setView] = useState<View3>('list');
  return (
    <SegmentedControl<View3>
      value={view}
      onChange={setView}
      options={[
        { value: 'list', label: 'Lista' },
        { value: 'board', label: 'Quadro' },
        { value: 'calendar', label: 'Agenda' },
      ]}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `options` | `{ value: T; label: string; icon?: ReactNode }[]` | — | Segmentos. |
| `value` | `T` | — | Segmento ativo (controlado). |
| `onChange` | `(value: T) => void` | — | Ao tocar num segmento. |
| `disabled` | `boolean` | `false` | Desabilita o controle inteiro. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

Exposto como `tablist`, com cada segmento como `tab` e `selected` no ativo. Não há
`disabled` por segmento.

!!! info "Diferença do web"
    O `SegmentedControl` é um componente do nativo (o web usa `ToggleGroup` ou `Tabs`).
    No iOS, o `Select` de `/ios` com `presentation="segmented"` dá o controle segmentado
    do sistema.

## `DropdownMenu`

Lista de ações secundárias ancorada a um gatilho — o "⋯" de uma linha. Escolher um item roda
`onSelect` e fecha; uma entrada `checkbox` roda `onSelect` e **continua aberta**, para
marcar duas opções seguidas.

```tsx
import { useState } from 'react';
import { Button, DropdownMenu, Icon } from 'tempest-react-native-sdk/ui';

export function RowActions() {
  const [archived, setArchived] = useState(false);
  return (
    <DropdownMenu
      trigger={<Button label="Ações" variant="secondary" />}
      placement="bottom-end"
      items={[
        { type: 'label', id: 'title', label: 'Pedido #123' },
        { type: 'item', id: 'edit', label: 'Editar', icon: <Icon name="pencil" size={16} />, onSelect: () => console.log('editar') },
        { type: 'checkbox', id: 'archived', label: 'Arquivado', checked: archived, onSelect: () => setArchived((v) => !v) },
        { type: 'separator', id: 'sep' },
        { type: 'item', id: 'delete', label: 'Excluir', danger: true, onSelect: () => console.log('excluir') },
      ]}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `trigger` | `ReactElement` | — | Elemento que abre o menu; recebe `onPress`. |
| `items` | `DropdownMenuEntry[]` | — | Entradas (veja abaixo). |
| `placement` | `'bottom-start' \| 'bottom-end' \| 'top-start' \| 'top-end'` | `'bottom-start'` | Posição; inverte na vertical se faltar espaço. |
| `portal` | `boolean` | — | Só paridade; o menu sempre flutua num `Modal`. |

| Entrada | Campos |
| --- | --- |
| `{ type: 'item' }` | `id`, `label`, `onSelect`, `icon?`, `danger?`, `disabled?` |
| `{ type: 'checkbox' }` | `id`, `label`, `checked`, `onSelect`, `icon?`, `disabled?` |
| `{ type: 'separator' }` | `id` |
| `{ type: 'label' }` | `id`, `label` |

Fecha com toque fora, botão voltar (Android), Escape e Tab (web). No web, setas, Home/End,
Enter e espaço navegam e ativam.

## `ContextMenu`

Menu aberto no ponto do toque: **toque longo** no celular, clique direito no web. Use para
ações sobre um item (uma mensagem, uma foto), sem botão visível.

```tsx
import { ContextMenu, ThemedText } from 'tempest-react-native-sdk/ui';

export function MessageWithMenu() {
  return (
    <ContextMenu
      items={[
        { label: 'Responder', onSelect: () => console.log('responder') },
        { label: 'Copiar texto', onSelect: () => console.log('copiar') },
        { separator: true },
        { label: 'Apagar', danger: true, onSelect: () => console.log('apagar') },
      ]}>
      <ThemedText>Segure esta mensagem</ThemedText>
    </ContextMenu>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `items` | `ContextMenuItem[]` | — | `{ label, onSelect?, disabled?, danger? }` ou `{ separator: true }`. |
| `children` | `ReactNode` | — | Área que abre o menu. |
| `trigger` | `'contextmenu' \| 'click' \| 'both'` | `'contextmenu'` | Gesto do ponteiro; o toque sempre usa o toque longo. |
| `longPressDelay` | `number` | `500` | Tempo do toque longo, em ms; `0` desliga. |
| `viewportMargin` | `number` | `8` | Distância mínima da borda da janela, em px. |

!!! info "Acessibilidade"
    Leitores de tela não têm "ponto do toque": o `ContextMenu` expõe a ação de
    acessibilidade `longpress`, que abre o menu logo abaixo do gatilho.

!!! tip "Menu do sistema no iOS"
    O `ContextMenu` de `/ui` é desenhado em JS. Para o menu de contexto do iOS, com a prévia
    levantada, use o `ContextMenu` de `tempest-react-native-sdk/ios` (mesma API de `items`).

!!! note "Duas formas de item"
    O `DropdownMenu` usa entradas com `type` e `id`; o `ContextMenu` usa `{ label }` e
    `{ separator: true }`, como no web. Não dá para reaproveitar a mesma lista nos dois.

## `Popover`

Painel flutuante com conteúdo livre, ancorado a um gatilho — filtros rápidos, uma ajuda
mais longa. Inverte para o outro lado quando falta espaço e fica sempre dentro da janela.

```tsx
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Popover, Switch } from 'tempest-react-native-sdk/ui';

export function FiltersPopover() {
  const [open, setOpen] = useState(false);
  return (
    <Popover trigger={<Button label="Filtros" variant="secondary" />} open={open} onOpenChange={setOpen} placement="bottom">
      <View style={{ gap: 8 }}>
        <Switch label="Só pendentes" />
        <Button label="Aplicar" size="sm" onPress={() => setOpen(false)} />
      </View>
    </Popover>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `trigger` | `ReactElement` | — | Recebe `onPress`, `aria-expanded` e `aria-controls`. |
| `children` | `ReactNode` | — | Conteúdo do painel. |
| `placement` | `'top' \| 'bottom' \| 'left' \| 'right'` | `'bottom'` | Lado preferido. |
| `open` / `defaultOpen` | `boolean` | — | Controlado / não controlado. |
| `onOpenChange` | `(open: boolean) => void` | — | Ao abrir ou fechar. |
| `closeOnEsc` | `boolean` | `true` | Fecha com Escape (web) e voltar (Android). |
| `closeOnOutsideClick` | `boolean` | `true` | Fecha com toque fora. |

## `Tooltip`

Dica curta sobre um controle: **toque longo** no celular, hover ou foco no web.

```tsx
import { Button, Tooltip } from 'tempest-react-native-sdk/ui';

export function HelpTooltip() {
  return (
    <Tooltip content="Copia o link público do relatório" placement="bottom">
      <Button label="Copiar link" variant="ghost" />
    </Tooltip>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `content` | `ReactNode` | — | Texto da dica. |
| `children` | `ReactElement` | — | Um único elemento tocável. |
| `placement` | `'top' \| 'bottom' \| 'left' \| 'right'` | `'top'` | Posição. |
| `openDelay` | `number` | `150` | Atraso no hover/foco (web), em ms. |
| `disabled` | `boolean` | `false` | Desliga a dica sem mexer no gatilho. |

!!! warning "Nada crítico na dica"
    No celular, pouca gente descobre o toque longo. Nunca coloque numa tooltip algo que a
    pessoa precisa saber para concluir a tarefa.

!!! info "Diferença do web"
    O balão é renderizado no fluxo, não num portal (`portal` é só paridade). O `Tooltip`
    encadeia os handlers do filho, então um `onLongPress` do gatilho continua funcionando.

## `ConfirmDialog`

Pergunta de confirmação antes de uma ação, construída sobre o `Modal` (tamanho `sm`). Use
`variant="danger"` para ações destrutivas.

```tsx
import { useState } from 'react';
import { Button, ConfirmDialog } from 'tempest-react-native-sdk/ui';

export function DeleteTask() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  async function remove() {
    setLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 800));
      setOpen(false);
    } finally {
      setLoading(false);
    }
  }
  return (
    <>
      <Button label="Excluir tarefa" onPress={() => setOpen(true)} />
      <ConfirmDialog
        open={open}
        title="Excluir tarefa?"
        description="Essa ação não pode ser desfeita."
        variant="danger"
        confirmLabel="Excluir"
        loading={loading}
        onConfirm={remove}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `open` | `boolean` | — | Visível ou não (controlado). |
| `title` | `ReactNode` | — | A pergunta. |
| `description` | `ReactNode` | — | Detalhe abaixo do título. |
| `confirmLabel` / `cancelLabel` | `string` | `'Confirmar'` / `'Cancelar'` | Textos dos botões. |
| `variant` | `'primary' \| 'danger'` | `'primary'` | `'danger'` pinta o botão de confirmar com o token de perigo. |
| `confirmIcon` | `ReactNode` | — | Ícone antes do texto de confirmar. |
| `loading` | `boolean` | `false` | Spinner no confirmar e todas as saídas bloqueadas. |
| `hideCancel` | `boolean` | `false` | Um botão só, para aviso. |
| `onConfirm` | `() => void \| Promise<void>` | — | Ao confirmar. |
| `onCancel` | `() => void` | — | Ao cancelar, tocar fora, Escape ou voltar. |

!!! warning "Com `loading`, o diálogo não fecha"
    Enquanto `loading` é `true`, nem Cancelar, nem toque fora, nem Escape, nem o botão
    voltar do Android chamam `onCancel`: cancelar no meio diria "cancelado" com a requisição
    ainda rodando. Feche o diálogo você mesmo (`setOpen(false)`) quando a promessa
    terminar — o `ConfirmDialog` não fecha sozinho depois do `onConfirm`.

### Aviso informativo: um botão só

```tsx
import { ConfirmDialog } from 'tempest-react-native-sdk/ui';

export function SessionExpired({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <ConfirmDialog
      open={open}
      title="Sua sessão expirou"
      description="Entre de novo para continuar."
      confirmLabel="OK"
      hideCancel
      onConfirm={onClose}
      onCancel={onClose}
    />
  );
}
```

Para vários diálogos empilhados ou abertos de fora do componente, veja `ModalsProvider` e
`useModals` em `/ui`.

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

- `Button` não tem `loading`: desabilite durante o envio para evitar pedido duplicado.
- FAB e `Toggle` só com ícone precisam de `aria-label`.
- Ação destrutiva passa por `ConfirmDialog` com `variant="danger"`.
- Tooltip não carrega informação crítica.

Relacionados: [Entrada de dados](inputs.md) · [Formulários (`/forms`)](../modules/forms.md) ·
[APIs de plataforma](../tutorial/platform-apis.md).
