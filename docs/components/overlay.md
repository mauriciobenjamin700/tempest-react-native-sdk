# Overlays

Tudo o que aparece **por cima** da tela: diálogos, painéis laterais, folhas inferiores,
menus, popovers, tooltips, toasts e o visualizador de imagens. A maior parte vem de
`tempest-react-native-sdk/ui`:

```tsx
import { Modal, ToastProvider, useToast } from 'tempest-react-native-sdk/ui';
```

O `/ui` não pede peer além das obrigatórias. Três subpaths completam a página:

| Subpath | O que traz | Instale também |
| --- | --- | --- |
| `tempest-react-native-sdk/animated` | `BottomSheet` com arraste e `Reveal` | `react-native-reanimated` `react-native-worklets` |
| `tempest-react-native-sdk/ios` | `NativeSheet` (sheet do SwiftUI) e `ContextMenu` nativo | `@expo/ui` `expo-glass-effect` `expo-haptics` `expo-symbols` |
| `tempest-react-native-sdk/android` | Snackbar Material 3 e `ToastAndroid` | `@expo/ui` |

```bash
npx expo install react-native-reanimated react-native-worklets
npx expo install @expo/ui expo-glass-effect expo-haptics expo-symbols
```

!!! info "Sem portal"
    No web, overlays vão para um portal no `document.body`. No React Native, `Modal`,
    `Drawer`, `Popover`, `DropdownMenu`, `ContextMenu` e `Lightbox` são construídos sobre o
    `Modal` do React Native, que já é uma janela nativa acima do app inteiro. Não há
    `PortalHost` para montar e a prop `portal` é aceita só por paridade.

!!! warning "Um diálogo por cima do outro no iOS"
    O UIKit não apresenta um segundo `Modal` a partir de um controller que já está
    apresentando. Um `ConfirmDialog` montado **ao lado** de um `Modal` aberto simplesmente
    não aparece no iOS. Renderize o diálogo secundário **dentro** dos `children` do
    primeiro. Detalhes em [`ModalsProvider`](#modalsprovider-e-usemodals).

## `Modal`

Diálogo centralizado sobre um fundo escurecido, com título, corpo que rola e rodapé de
ações.

```tsx
import { useState } from 'react';

import { Button, Input, Modal } from 'tempest-react-native-sdk/ui';

export function EditNameModal() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <Button label="Editar nome" onPress={() => setOpen(true)} />
      <Modal
        open={open}
        onClose={close}
        title="Editar nome"
        fullscreenOnMobile
        footer={<Button label="Salvar" onPress={close} />}>
        <Input label="Nome" />
      </Modal>
    </>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `open` | `boolean` | — | Visível ou não. |
| `onClose` | `() => void` | — | Chamado no fechar (botão, fundo, voltar do Android, `Escape` na web). |
| `title` | `ReactNode` | — | Cabeçalho. Texto vira `Text`. |
| `children` | `ReactNode` | — | Corpo; rola quando passa da altura da tela. |
| `footer` | `ReactNode` | — | Fileira de ações abaixo do corpo. |
| `size` | `'sm' \| 'md' \| 'lg' \| 'xl' \| '2xl' \| '3xl'` | `'md'` | Largura máxima: 400, 560, 800, 1024, 1280, 1440. |
| `closeOnBackdrop` | `boolean` | `true` | Fecha ao tocar no fundo. |
| `closeOnEsc` | `boolean` | `true` | Fecha com `Escape` (web), voltar do Android e o gesto de dispensar do iOS. |
| `hideCloseButton` | `boolean` | `false` | Esconde o X do cabeçalho. |
| `fullscreen` | `boolean` | `false` | Tela cheia em qualquer largura. |
| `fullscreenOnMobile` | `boolean` | `false` | Tela cheia abaixo de 640dp. |
| `aria-label` | `string` | — | Nome acessível quando não há `title` em texto. |
| `closeLabel` | `string` | `'Fechar'` | Nome acessível do botão fechar. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do cartão do diálogo. |
| `testID` | `string` | — | ID de teste (o fundo recebe `<testID>-backdrop`). |

!!! tip "Acessibilidade"
    O `Modal` nativo isola o leitor de tela (no iOS, `aria-modal` liga
    `accessibilityViewIsModal`). Na web, o react-native-web prende o foco no diálogo. O
    fade some quando o sistema pede movimento reduzido. Em tela cheia, o conteúdo respeita
    todos os insets de safe area, inclusive o notch em paisagem.

!!! info "Diferença do web"
    `closeOnEsc` também governa o botão voltar do Android e o gesto de dispensar do iOS,
    porque no nativo os três são o mesmo pedido de "sair do diálogo". `closeLabel` existe
    porque o SDK nativo não tem catálogo de i18n.

## `Drawer`

Painel preso a uma borda da tela. Desliza com `Animated` e o fundo faz fade; os dois são
pulados com movimento reduzido.

```tsx
import { useState } from 'react';

import { Button, Checkbox, Drawer } from 'tempest-react-native-sdk/ui';

export function FiltersDrawer() {
  const [open, setOpen] = useState(false);
  const [available, setAvailable] = useState(false);

  return (
    <>
      <Button label="Filtros" variant="secondary" onPress={() => setOpen(true)} />
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Filtros"
        placement="right"
        mobilePlacement="bottom"
        showHandle
        footer={<Button label="Aplicar" onPress={() => setOpen(false)} />}>
        <Checkbox label="Só disponíveis" checked={available} onChange={setAvailable} />
      </Drawer>
    </>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `open` | `boolean` | — | Visível ou não. |
| `onClose` | `() => void` | — | Chamado no fechar. |
| `placement` | `'right' \| 'left' \| 'top' \| 'bottom'` | `'right'` | Borda de onde o painel sai. |
| `mobilePlacement` | `DrawerPlacement` | — | Borda usada abaixo de 768dp (`'bottom'` no telefone). |
| `showHandle` | `boolean` | `false` | Pílula de arraste em `top`/`bottom` (só visual). |
| `title` | `ReactNode` | — | Cabeçalho. |
| `footer` | `ReactNode` | — | Rodapé fixo. |
| `closeOnBackdrop` | `boolean` | `true` | Fecha ao tocar no fundo. |
| `closeOnEsc` | `boolean` | `true` | Fecha com `Escape` (web) e voltar do Android. |
| `hideCloseButton` | `boolean` | `false` | Esconde o X. |
| `closeLabel` | `string` | `'Fechar'` | Nome acessível do fechar. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do painel. |
| `testID` | `string` | — | ID de teste. |

!!! tip "`Drawer` com `mobilePlacement=\"bottom\"` ou `BottomSheet`?"
    O `Drawer` de baixo não arrasta: a pílula é só visual. Para uma folha que o usuário
    arrasta para baixo para fechar, use o [`BottomSheet`](#bottomsheet) de `/animated` ou,
    no iOS, o [`NativeSheet`](#nativesheet-ios).

## `ConfirmDialog`

Pergunta rápida de confirmação sobre um `Modal` tamanho `sm`. Use `variant="danger"` em
ações destrutivas.

```tsx
import { useState } from 'react';

import { Button, ConfirmDialog } from 'tempest-react-native-sdk/ui';

async function deleteOrder(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 800));
}

export function DeleteOrderButton() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  return (
    <>
      <Button label="Excluir" variant="ghost" onPress={() => setOpen(true)} />
      <ConfirmDialog
        open={open}
        title="Excluir pedido?"
        description="Essa ação não pode ser desfeita."
        variant="danger"
        confirmLabel="Excluir"
        loading={loading}
        onCancel={() => setOpen(false)}
        onConfirm={async () => {
          setLoading(true);
          await deleteOrder();
          setLoading(false);
          setOpen(false);
        }}
      />
    </>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `open` | `boolean` | — | Visível ou não. |
| `title` | `ReactNode` | — | A pergunta. |
| `description` | `ReactNode` | — | Detalhe, no corpo do `Modal`. |
| `confirmLabel` | `string` | `'Confirmar'` | Rótulo do botão de confirmar. |
| `cancelLabel` | `string` | `'Cancelar'` | Rótulo do botão de cancelar. |
| `variant` | `'primary' \| 'danger'` | `'primary'` | `'danger'` pinta o confirmar com o token de perigo. |
| `confirmIcon` | `ReactNode` | — | Ícone antes do rótulo de confirmar. |
| `loading` | `boolean` | `false` | Confirmação em andamento: spinner, Cancelar desabilitado e **nenhuma** saída chama `onCancel`. |
| `hideCancel` | `boolean` | `false` | Só um botão, para um aviso de "OK". |
| `onConfirm` | `() => void \| Promise<void>` | — | Chamado no confirmar. |
| `onCancel` | `() => void` | — | Chamado no cancelar, fundo, voltar ou `Escape`. |

!!! warning "Enquanto `loading`, não dá para sair"
    Com `loading`, fundo, `Escape` e o voltar do Android são ignorados e o X some.
    Cancelar no meio da requisição diria "cancelado" com o pedido ainda rodando. Garanta
    que `loading` volte a `false` também no `catch`.

## `ModalsProvider` e `useModals`

API **imperativa** de diálogos: abra um modal de conteúdo ou uma confirmação de qualquer
lugar, sem guardar `open` em estado. Monte o provider uma vez, perto da raiz.

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';

import { ModalsProvider } from 'tempest-react-native-sdk/ui';

export default function RootLayout() {
  return (
    <ModalsProvider>
      <Stack />
    </ModalsProvider>
  );
}
```

```tsx
import { Button, ThemedText, useModals } from 'tempest-react-native-sdk/ui';

async function archiveAll(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 800));
}

export function ArchiveActions() {
  const modals = useModals();

  return (
    <>
      <Button
        label="Arquivar tudo"
        onPress={() =>
          modals.confirm({
            title: 'Arquivar tudo?',
            message: 'As conversas saem da caixa de entrada.',
            confirmLabel: 'Arquivar',
            danger: true,
            onConfirm: archiveAll,
          })
        }
      />
      <Button
        label="Sobre"
        variant="ghost"
        onPress={() => {
          const id = modals.open({
            title: 'Sobre',
            size: 'sm',
            children: <ThemedText onPress={() => modals.close(id)}>Versão 1.0. Toque para fechar.</ThemedText>,
          });
        }}
      />
    </>
  );
}
```

| Método de `ModalsApi` | Assinatura | Descrição |
| --- | --- | --- |
| `open` | `(options: OpenModalOptions) => string` | Empilha um modal de conteúdo e devolve o id. |
| `confirm` | `(options: ConfirmModalOptions) => string` | Empilha um `ConfirmDialog` e devolve o id. |
| `close` | `(id: string) => void` | Remove um modal da pilha. |
| `closeAll` | `() => void` | Esvazia a pilha. |

`OpenModalOptions`: `children` (obrigatório), `title`, `size` (`'md'`), `closeOnBackdrop`
(`true`), `closeOnEsc` (`true`), `hideCloseButton`, `onClose`.

`ConfirmModalOptions`: `message` (obrigatório), `title`, `confirmLabel` (`'Confirmar'`),
`cancelLabel` (`'Cancelar'`), `danger`, `hideCancel`, `onConfirm`, `onCancel`. Se
`onConfirm` devolve uma promessa, o diálogo fica em `loading` até ela resolver.

!!! warning "`useModals` fora do provider lança erro"
    `useModals()` sem um `ModalsProvider` acima lança
    `Error('useModals must be used within a <ModalsProvider>')`. O provider **não** é
    montado pelo `TempestProvider` nem pelo `AppProviders`: monte você.

!!! info "Pilha aninhada"
    Cada entrada nova é renderizada **dentro** da janela nativa da anterior, então a mais
    recente fica por cima no Android, no iOS e na web, e o voltar/`Escape` fecha a do topo
    primeiro. Como a pilha mora na raiz, ela não aparece por cima de um `Modal`/`Drawer` de
    componente já aberto no iOS: lá dentro, renderize o diálogo nos `children` ou monte
    outro `ModalsProvider` no conteúdo do diálogo.

## `Popover`

Painel leve ancorado a um gatilho. Abre no toque do gatilho e fecha com toque fora,
voltar (Android) ou `Escape` (web). Se não cabe do lado pedido, vira para o oposto e é
contido na janela.

```tsx
import { Button, Popover, ThemedText } from 'tempest-react-native-sdk/ui';

export function ShippingInfo() {
  return (
    <Popover trigger={<Button label="Frete" variant="secondary" />} placement="bottom">
      <ThemedText>Grátis acima de R$ 99 para todo o Brasil.</ThemedText>
    </Popover>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `trigger` | `ReactElement` | — | Elemento pressionável; recebe `onPress`, `aria-expanded` e `aria-controls`. |
| `children` | `ReactNode` | — | Conteúdo do painel. Texto vira `Text` do tema. |
| `placement` | `'top' \| 'bottom' \| 'left' \| 'right'` | `'bottom'` | Lado preferido. |
| `open` / `onOpenChange` | `boolean` / `(open) => void` | — | Modo controlado. |
| `defaultOpen` | `boolean` | `false` | Estado inicial no modo não controlado. |
| `closeOnEsc` | `boolean` | `true` | Fecha com `Escape` (web) e voltar (Android). |
| `closeOnOutsideClick` | `boolean` | `true` | Fecha com toque fora do painel. |
| `portal` | `boolean` | — | Aceito por paridade; o painel sempre flutua num `Modal`. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do painel. |
| `testID` | `string` | — | ID de teste. |

!!! info "Diferença do web"
    O gatilho recebe `onPress`, não `onClick`. O `onPress` do próprio gatilho continua
    sendo chamado antes de alternar o painel.

## `Tooltip`

Dica curta sobre um elemento. No Android e no iOS **abre no toque longo** e some 1,5 s
depois de soltar o dedo; na web, abre no hover/foco depois de `openDelay`.

```tsx
import { Button, Tooltip } from 'tempest-react-native-sdk/ui';

export function CopyLinkButton() {
  return (
    <Tooltip content="Copia o link da página">
      <Button label="Copiar link" variant="ghost" />
    </Tooltip>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `content` | `ReactNode` | — | Conteúdo. Texto puro é o recomendado. |
| `children` | `ReactElement` | — | Um único elemento pressionável. |
| `placement` | `'top' \| 'bottom' \| 'left' \| 'right'` | `'top'` | Posição em relação ao gatilho. |
| `disabled` | `boolean` | `false` | Desliga a dica sem mexer no gatilho. |
| `openDelay` | `number` | `150` | Atraso (ms) do hover/foco na web. |
| `portal` | `boolean` | — | Aceito por paridade; a bolha sempre renderiza no fluxo. |

!!! warning "Pode ser cortado por `overflow: hidden`"
    A bolha é posicionada em absoluto junto ao gatilho (um `Modal` roubaria o hover na
    web), então um ancestral com `overflow: 'hidden'` a corta, e ela não é reposicionada
    na borda da janela. Não coloque informação essencial só no tooltip: no toque, pouca
    gente descobre o toque longo.

!!! tip "Acessibilidade"
    O texto de `content` também vira o `accessibilityHint` do gatilho, o equivalente
    nativo do `aria-describedby`. Leitores de tela leem a dica sem precisar do toque longo.

## `DropdownMenu`

Menu de ações ancorado a um botão (o "⋯" de um item). Ações fecham o menu; entradas
`checkbox` mantêm o menu aberto para alternar mais de uma.

```tsx
import { useState } from 'react';

import { Button, DropdownMenu, Icon } from 'tempest-react-native-sdk/ui';

export function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  const [pinned, setPinned] = useState(false);

  return (
    <DropdownMenu
      trigger={<Button label="Ações" variant="ghost" leftIcon={<Icon name="ellipsis-vertical" size={18} />} />}
      placement="bottom-end"
      items={[
        { type: 'label', id: 'title', label: 'Pedido #42' },
        { type: 'item', id: 'edit', label: 'Editar', icon: <Icon name="pencil" size={18} />, onSelect: onEdit },
        { type: 'checkbox', id: 'pin', label: 'Fixar no topo', checked: pinned, onSelect: () => setPinned((v) => !v) },
        { type: 'separator', id: 'sep' },
        { type: 'item', id: 'delete', label: 'Excluir', danger: true, onSelect: onDelete },
      ]}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `trigger` | `ReactElement` | — | Elemento pressionável que abre o menu. |
| `items` | `DropdownMenuEntry[]` | — | `item`, `checkbox`, `separator` ou `label` (todos com `id`). |
| `placement` | `'bottom-start' \| 'bottom-end' \| 'top-start' \| 'top-end'` | `'bottom-start'` | Posição; vira na vertical sem espaço. |
| `portal` | `boolean` | — | Aceito por paridade. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do menu. |
| `testID` | `string` | — | ID de teste. |

## `ContextMenu`

Menu aberto **no ponto do toque**: toque longo no Android/iOS, clique direito na web, ou
toque simples com `trigger="click"`. É o menu em JS do SDK, com o mesmo visual nas três
plataformas.

```tsx
import { ContextMenu, ThemedText, useToast } from 'tempest-react-native-sdk/ui';

export function MessageBubble({ text }: { text: string }) {
  const toast = useToast();

  return (
    <ContextMenu
      items={[
        { label: 'Responder', onSelect: () => toast.info('Respondendo') },
        { label: 'Copiar', onSelect: () => toast.success('Copiado') },
        { separator: true },
        { label: 'Apagar', danger: true, onSelect: () => toast.warning('Apagada') },
      ]}>
      <ThemedText>{text}</ThemedText>
    </ContextMenu>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `items` | `ContextMenuItem[]` | — | `{ label, onSelect?, disabled?, danger? }` ou `{ separator: true }`. |
| `children` | `ReactNode` | — | Área que abre o menu. |
| `trigger` | `'contextmenu' \| 'click' \| 'both'` | `'contextmenu'` | Gesto de ponteiro. Toque sempre tem o toque longo. |
| `longPressDelay` | `number` | `500` | Tempo (ms) do toque longo; `0` desliga. |
| `viewportMargin` | `number` | `8` | Distância mínima da borda da janela. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do painel do menu. |
| `testID` | `string` | — | ID de teste. |

!!! tip "Acessibilidade"
    Leitor de tela não tem posição de dedo: o componente expõe a ação de acessibilidade
    `longpress`, que abre o menu logo abaixo da área. O toque longo que abre o menu consome
    o gesto, então o `onPress` da área não dispara junto.

!!! info "Menu do sistema no iOS"
    Quer o menu nativo do iOS, com a prévia "levantada" e o blur do sistema? Use o
    `ContextMenu` de `tempest-react-native-sdk/ios`. Ele tem a mesma API, mas `label` é
    `string`, `children` é um único elemento e `longPressDelay`/`viewportMargin` não
    existem (o iOS controla tempo e posição). É só iOS: escolha com `Platform.OS`.

## `ToastProvider` e `useToast`

Notificações transientes ("Salvo", "Item removido"). O provider desenha a pilha; o hook
devolve a API imperativa.

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';

import { ToastProvider } from 'tempest-react-native-sdk/ui';

export default function RootLayout() {
  return (
    <ToastProvider position="bottom-center" defaultDuration={3000}>
      <Stack />
    </ToastProvider>
  );
}
```

```tsx
import { Button, useToast } from 'tempest-react-native-sdk/ui';

export function SaveButton() {
  const toast = useToast();

  return (
    <Button
      label="Salvar"
      onPress={() => {
        toast.success('Salvo!');
        toast.show({
          id: 'sync',
          title: 'Sincronização',
          description: 'Em andamento…',
          variant: 'info',
          duration: 0,
        });
      }}
    />
  );
}
```

| Prop de `ToastProvider` | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `position` | `'top-right' \| 'top-left' \| 'top-center' \| 'bottom-right' \| 'bottom-left' \| 'bottom-center'` | `'top-right'` | Onde a pilha aparece. |
| `defaultDuration` | `number` | `4000` | Tempo (ms) até sumir sozinho. |
| `children` | `ReactNode` | — | O app. |

| Método de `ToastApi` | Assinatura |
| --- | --- |
| `show` | `(options: ToastOptions) => string` (devolve o id) |
| `success` / `error` / `warning` / `info` | `(description: string, options?) => string` |
| `dismiss` | `(id: string) => void` |

`ToastOptions`: `id`, `title`, `description`, `variant` (`'success' \| 'warning' \|
'error' \| 'info'`), `duration` (`0` = só some quando dispensado), `icon`, `iconLabel` e
`align` (`'start' \| 'center'`).

!!! tip "Já vem montado no `AppProviders`"
    Se o app usa `AppProviders` de `tempest-react-native-sdk`, ele já monta um
    `ToastProvider` em `bottom-center` e `useToast` funciona em qualquer tela. Com só o
    `TempestProvider`, monte o seu. Fora de um provider, `useToast()` lança
    `Error('useToast must be used inside a <ToastProvider>')`.

!!! warning "Toast atrás de um `Modal` (Android e iOS)"
    O `Modal` do React Native é uma janela nativa separada; toasts mostrados com um
    `Modal`/`Drawer` aberto ficam **atrás** dele. Mostre o toast depois de fechar o
    diálogo, ou monte um segundo `ToastProvider` dentro do conteúdo do diálogo.

!!! info "Diferença do web"
    Mostrar um toast com o `id` de um que já está na tela **substitui** o existente (e
    reinicia o tempo) em vez de empilhar um duplicado. Toast sem texto e sem ícone não
    aparece: `toast.error('')` devolve o id e não desenha nada.

## `Lightbox`

Visualizador de imagens em tela cheia: contador, fechar, anterior/próxima, miniaturas e
legendas, desenhado com `expo-image`. Deslizar para os lados navega em todas as
plataformas; vizinhas são pré-carregadas.

```tsx
import { useState } from 'react';
import { Pressable } from 'react-native';

import { Image, Lightbox, type LightboxItem } from 'tempest-react-native-sdk/ui';

const PHOTOS: LightboxItem[] = [
  { src: 'https://picsum.photos/id/10/1200/800', alt: 'Floresta', caption: 'Trilha norte' },
  { src: 'https://picsum.photos/id/20/1200/800', alt: 'Mesa de trabalho' },
];

export function Gallery() {
  const [index, setIndex] = useState<number | null>(null);

  return (
    <>
      {PHOTOS.map((photo, i) => (
        <Pressable key={photo.src} onPress={() => setIndex(i)}>
          <Image src={photo.src} alt={photo.alt} style={{ width: 120, height: 80 }} />
        </Pressable>
      ))}
      <Lightbox
        items={PHOTOS}
        open={index !== null}
        index={index ?? 0}
        onIndexChange={setIndex}
        onClose={() => setIndex(null)}
      />
    </>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `items` | `LightboxItem[]` | — | `src`, `alt` (obrigatório), `caption?`, `thumbnail?`. |
| `open` | `boolean` | — | Visível ou não. |
| `onClose` | `() => void` | — | Chamado no fechar. |
| `index` | `number` | `0` | Imagem mostrada. |
| `onIndexChange` | `(index: number) => void` | — | Passado, torna o índice controlado. |
| `showThumbnails` | `boolean` | `true` com mais de 1 item | Faixa de miniaturas. |
| `showCounter` | `boolean` | `true` | Contador `3 / 12`. |
| `loop` | `boolean` | `true` | Volta ao início nas pontas. |
| `closeLabel` / `previousLabel` / `nextLabel` | `string` | `'Fechar'` / `'Imagem anterior'` / `'Próxima imagem'` | Nomes acessíveis. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da raiz. |

!!! tip "`alt` é obrigatório"
    Uma galeria de imagens sem rótulo é inutilizável com leitor de tela, por isso `alt` é
    obrigatório no tipo.

## `BottomSheet`

Folha inferior **arrastável**, de `tempest-react-native-sdk/animated`: arrastar a alça
para baixo fecha, o fundo faz fade e a animação roda na thread de UI com Reanimated.

```tsx
import { useState } from 'react';

import { BottomSheet } from 'tempest-react-native-sdk/animated';
import { Button, ListTile } from 'tempest-react-native-sdk/ui';

export function ShareSheet() {
  const [visible, setVisible] = useState(false);
  const close = () => setVisible(false);

  return (
    <>
      <Button label="Compartilhar" onPress={() => setVisible(true)} />
      <BottomSheet
        visible={visible}
        onClose={close}
        title="Compartilhar"
        subtitle="Escolha um destino"
        scrollable
        maxHeight="70%">
        <ListTile title="Copiar link" onPress={close} />
        <ListTile title="Enviar por e-mail" onPress={close} />
      </BottomSheet>
    </>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `visible` | `boolean` | — | Visível ou não. |
| `onClose` | `() => void` | — | Chamado no arraste para baixo, no fundo, no X e no voltar do Android. |
| `title` / `subtitle` | `string` | — | Cabeçalho. |
| `children` | `ReactNode` | — | Conteúdo. |
| `footer` | `ReactNode` | — | Rodapé fixo. |
| `headerRight` | `ReactNode` | — | Ações antes do X. |
| `closeIcon` | `ReactNode` | `×` | Troca o ícone do fechar. |
| `scrollable` | `boolean` | `false` | Corpo num `ScrollView`. |
| `maxHeight` | `number \| \`${number}%\`` | — | Altura máxima da folha. |

!!! warning "Peers do `/animated`"
    Importar de `/animated` exige `react-native-reanimated` e `react-native-worklets`
    instalados (e o plugin do Babel do Reanimated, que o `babel-preset-expo` já liga). Sem
    elas, o import quebra no bundle. O `/ui` não depende delas.

!!! info "Repare no nome da prop"
    O `BottomSheet` usa `visible`, não `open` como `Modal` e `Drawer`, e os rótulos do
    fechar são fixos em PT-BR (`'Fechar'`).

## `NativeSheet` (iOS)

A sheet **nativa** do iOS (SwiftUI `.sheet` via `@expo/ui`): detents, alça do sistema,
dispensar arrastando e a física de mola do sistema. Os `children` são views React Native
hospedadas na sheet. Mesma forma do `BottomSheet` (`visible`, `onClose`, `title`,
`subtitle`, `headerRight`, `footer`).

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

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `visible` / `onClose` | `boolean` / `() => void` | — | Controle da apresentação. |
| `detents` | `NativeSheetDetent[]` | `['medium', 'large']` | Alturas: `'medium'`, `'large'`, `{ fraction }` em `(0, 1]` ou `{ height }` em pontos. Inválidas são descartadas. |
| `selectedDetent` | `NativeSheetDetent` | — | Detent atual (controlado). |
| `onDetentChange` | `(detent) => void` | — | Chamado quando o usuário arrasta para outro detent. |
| `dragIndicator` | `'automatic' \| 'visible' \| 'hidden'` | `'visible'` | Alça do sistema. |
| `fitToContents` | `boolean` | `false` | Altura pelo conteúdo, ignorando `detents`. |
| `dismissible` | `boolean` | `true` | `false` desliga o dispensar arrastando. |
| `onDismissed` | `() => void` | — | Depois da animação de saída e do desmonte. |

`DEFAULT_NATIVE_SHEET_DETENTS` e `normalizeDetents(detents)` também são exportados, caso
você precise da mesma normalização (descarta inválidos e duplicados) no seu código.

!!! danger "Só iOS"
    Fora do iOS, `NativeSheet` **lança erro em desenvolvimento** e renderiza `null` em
    produção. Escolha com `Platform.OS === 'ios'`, como no exemplo. Ele também precisa de
    um development build (o `@expo/ui` não está no Expo Go).

## Snackbar e toast do Android

`tempest-react-native-sdk/android` traz o snackbar **Material 3** (Jetpack Compose via
`@expo/ui`) e o `ToastAndroid` do sistema.

```tsx
import { Platform } from 'react-native';

import { MaterialSnackbarProvider, showAndroidToast, useMaterialSnackbar } from 'tempest-react-native-sdk/android';
import { Button } from 'tempest-react-native-sdk/ui';

function RemoveItemButton({ onUndo }: { onUndo: () => void }) {
  const snackbar = useMaterialSnackbar();

  return (
    <Button
      label="Remover"
      onPress={async () => {
        const result = await snackbar.show({ message: 'Item removido', actionLabel: 'Desfazer' });
        if (result === 'actionPerformed') onUndo();
        else showAndroidToast('Removido de vez', 'short');
      }}
    />
  );
}

export function AndroidCart({ onUndo }: { onUndo: () => void }) {
  if (Platform.OS !== 'android') return null;

  return (
    <MaterialSnackbarProvider actionOnNewLine={false}>
      <RemoveItemButton onUndo={onUndo} />
    </MaterialSnackbarProvider>
  );
}
```

| Prop de `MaterialSnackbarProvider` | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | Subárvore onde `useMaterialSnackbar` funciona. |
| `containerColor` | `ColorValue` | `inverseSurface` do M3 | Fundo. |
| `contentColor` | `ColorValue` | `inverseOnSurface` | Cor da mensagem. |
| `actionContentColor` | `ColorValue` | `inversePrimary` | Cor da ação. |
| `dismissActionContentColor` | `ColorValue` | — | Cor do X de `withDismissAction`. |
| `actionOnNewLine` | `boolean` | `false` | Ação abaixo da mensagem. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da view raiz. |

`useMaterialSnackbar().show(options)` recebe `message`, `actionLabel?`,
`withDismissAction?` e `duration?` (`'short'` sem ação, `'indefinite'` com ação) e devolve
uma promessa de `'actionPerformed'` ou `'dismissed'`. Chamadas feitas com um snackbar na
tela esperam a vez, como no `SnackbarHostState` do Compose.

`showAndroidToast(message, duration?)` mostra o `ToastAndroid` do sistema (`'short'` ≈ 2 s,
`'long'` ≈ 3,5 s): só texto, sem ação, desenhado pelo SO acima de qualquer janela, então
sobrevive à navegação.

!!! danger "Só Android"
    Fora do Android, `useMaterialSnackbar` e `showAndroidToast` lançam erro em
    desenvolvimento; em produção, `show` resolve `'dismissed'` sem mostrar nada e o toast
    não faz nada. O `MaterialSnackbarProvider` nunca descarta os `children` (em produção
    fora do Android ele só os renderiza). Para o mesmo código em todas as plataformas, use
    o `useToast` do `/ui`.

## `Reveal`

Não é overlay, mas mora em `/animated` junto do `BottomSheet`: anima a **entrada** do
conteúdo (fade com deslocamento de 24dp ou escala 0,95) com um `Keyframe` do Reanimated
na thread de UI.

```tsx
import { FlatList } from 'react-native';

import { Reveal } from 'tempest-react-native-sdk/animated';
import { Card, ThemedText } from 'tempest-react-native-sdk/ui';

const STEPS = [
  { id: '1', title: 'Diagnóstico' },
  { id: '2', title: 'Proposta' },
  { id: '3', title: 'Entrega' },
];

export function StepsList() {
  return (
    <FlatList
      data={STEPS}
      keyExtractor={(step) => step.id}
      renderItem={({ item, index }) => (
        <Reveal variant="up" delay={index * 80}>
          <Card>
            <ThemedText type="subtitle">{item.title}</ThemedText>
          </Card>
        </Reveal>
      )}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `variant` | `'fade' \| 'up' \| 'down' \| 'left' \| 'right' \| 'scale'` | `'up'` | Tipo de entrada. |
| `delay` | `number` | `0` | Atraso (ms). Use `index * 80` para escalonar. |
| `duration` | `number` | `420` | Duração (ms). |
| `once` / `threshold` / `rootMargin` / `as` | — | — | Aceitos por paridade; sem efeito no nativo. |

Também aceita todas as `ViewProps`.

!!! info "Diferença do web"
    O React Native não tem `IntersectionObserver`: a entrada toca quando o elemento
    **monta**. Numa `FlatList` os itens montam conforme entram na tela, o que dá o efeito
    de "revelar ao rolar"; num `ScrollView`, tudo monta de uma vez. Com movimento reduzido
    ligado no sistema, nenhuma animação é anexada.

## O que não existe no nativo

| Web | No nativo |
| --- | --- |
| `Portal` | Não se aplica: overlays usam o `Modal` nativo. |
| `HoverCard` | Não se aplica: não há hover em telas de toque. Use `Popover`. |
| `ClickOutside` / `useClickOutside` | Não se aplica: use `Popover`/`Modal` com fechar no fundo. |
| `useFocusTrap` / `useScrollLock` | O `Modal` nativo já isola o foco e a rolagem. |

## Recapitulando

- `Modal`, `Drawer`, `ConfirmDialog` e `Lightbox` são janelas nativas: sem portal, com
  voltar do Android e `Escape` da web chamando `onClose`.
- No iOS, diálogo secundário vai **dentro** do primeiro.
- `useModals` e `useToast` são APIs imperativas; só o `ToastProvider` vem montado (via
  `AppProviders`).
- `Popover`, `Tooltip`, `DropdownMenu` e `ContextMenu` cobrem os menus e dicas; no toque, o
  tooltip é toque longo.
- `/animated` traz o `BottomSheet` arrastável e o `Reveal`; `/ios` o `NativeSheet` e o menu
  do sistema; `/android` o snackbar Material 3. Os dois últimos são de uma plataforma só.
