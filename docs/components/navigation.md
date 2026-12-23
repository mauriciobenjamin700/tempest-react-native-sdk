# Navegação

Componentes que mostram **onde o usuário está** e **para onde ele pode ir**: a barra do
topo, a navegação lateral de tablet, a barra inferior do telefone, abas de conteúdo,
indicador de etapas, fluxo em etapas e paginação. Todos vêm de `tempest-react-native-sdk/ui`:

```tsx
import { AppBar, Sidebar, Tabs } from 'tempest-react-native-sdk/ui';
```

O `/ui` não pede nenhuma peer além das obrigatórias (`expo-router`,
`react-native-safe-area-context`, `react-native-svg`...), que você já instalou em
[Instalação](../installation.md).

!!! info "O SDK não navega por você"
    Nenhum componente desta página chama o Expo Router. Eles recebem o item ativo
    (`value`, `activeId`, `current`) e avisam a escolha (`onChange`, `onBack`); quem troca
    de tela é o seu código, com `router.push`/`router.back` ou com o navegador que você usa.
    A exceção é o `AppTabs`, que **é** um navegador do Expo Router e por isso mora em
    `/layouts` (veja [Layout](layout.md#apptabs) e o tutorial
    [Abas e layouts](../tutorial/layouts.md)).

## `AppBar`

A barra do topo de uma tela: área à esquerda (botão voltar ou marca), título e ações à
direita. Já aplica o safe area do topo, então não precisa de `SafeAreaView` em volta.

```tsx
import { router } from 'expo-router';
import { View } from 'react-native';

import { AppBar, Button } from 'tempest-react-native-sdk/ui';

export default function ProfileScreen() {
  return (
    <View style={{ flex: 1 }}>
      <AppBar
        title="Perfil"
        showBack
        onBack={router.back}
        actions={<Button label="Salvar" size="sm" variant="ghost" />}
      />
    </View>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `title` | `ReactNode` | — | Título. Texto vira um `Text` de uma linha anunciado como cabeçalho de nível 1. |
| `showBack` | `boolean` | `false` | Mostra o botão voltar (só se houver `onBack` no Android/iOS). |
| `onBack` | `() => void` | — | Ação do voltar. Sem default no nativo; na web cai em `history.back()`. |
| `backLabel` | `string` | `tempest.appBar.back` ("Voltar") | Nome acessível do botão voltar; vence o catálogo. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma dos rótulos embutidos. |
| `backIcon` | `ReactNode` | seta do SDK | Troca o ícone do voltar. |
| `leading` | `ReactNode` | — | Substitui toda a área da esquerda (voltar + marca). |
| `brand` | `ReactNode` | — | Marca ao lado do voltar, numa linha só. |
| `actions` | `ReactNode` | — | Ações à direita. |
| `centered` | `boolean` | `false` | Centraliza o título, equilibrando as laterais pela largura medida. |
| `tone` | `'surface' \| 'primary' \| 'inverse' \| 'transparent'` | `'surface'` | Cor da barra. |
| `bordered` | `boolean` | `true` | Borda inferior. |
| `safeArea` | `boolean` | `true` | Aplica o inset do topo (e laterais fora do `AppShell`). |
| `sticky` | `boolean` | — | Aceito por paridade; não faz nada no nativo. |

Além disso, aceita todas as `ViewProps` (`style`, `testID`...).

!!! warning "Sem `onBack`, sem botão voltar"
    No Android e no iOS não há histórico para desempilhar, então `showBack` sem `onBack`
    **não desenha nada** em vez de mostrar um botão morto. Passe `router.back` (Expo
    Router) ou o `goBack` do seu navegador.

!!! info "Diferença do web"
    `sticky` não tem efeito: renderize a barra **fora** do `ScrollView` e ela fica no
    topo. `tone="inverse"` troca os tokens `text`/`background` do tema, mas os componentes
    em `actions` continuam com o tema da página.

!!! tip "Acessibilidade"
    O título é anunciado como cabeçalho e, no Android e na web, como live region polida:
    trocar o título lê o novo valor. O botão voltar tem 40dp com `hitSlop` de 4dp, um alvo
    de toque de 48dp.

## `Sidebar`

Navegação lateral para janelas de tablet e desktop. Use com `<Show above="md">` ou no
slot `sidebar` do [`AppShell`](layout.md#appshell). O cabeçalho e o rodapé ficam fixos e a
lista rola.

```tsx
import { router, usePathname, type Href } from 'expo-router';

import { Badge, Icon, Sidebar, type SidebarEntry } from 'tempest-react-native-sdk/ui';

const ITEMS: SidebarEntry<Href & string>[] = [
  { type: 'section', key: 'monitor', label: 'Monitoramento' },
  { key: '/overview', label: 'Visão geral', icon: <Icon name="house" size={20} /> },
  {
    key: '/alerts',
    label: 'Alertas',
    icon: <Icon name="bell" size={20} />,
    badge: <Badge label="3" variant="danger" />,
  },
  { type: 'separator', key: 'sep' },
  { key: '/settings', label: 'Ajustes', icon: <Icon name="settings" size={20} /> },
];

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar
      header="Painel"
      items={ITEMS}
      match="route"
      value={pathname}
      onChange={(key) => router.push(key)}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `items` | `SidebarEntry<K>[]` | — | Itens, seções (`type: 'section'`) e separadores (`type: 'separator'`). |
| `value` | `string` | — | Chave ativa (`match="key"`) ou a rota atual (`match="route"`). |
| `match` | `'key' \| 'route'` | `'key'` | Com `'route'`, acende o item cujo `href` (ou `key`) é o caminho mais longo que cobre `value`. |
| `onChange` | `(key: K) => void` | — | Chamado com a `key` do item tocado. |
| `header` | `ReactNode` | — | Topo fixo. Texto vira `Text` do tema. |
| `footer` | `ReactNode` | — | Rodapé fixo. |
| `collapsed` | `boolean` | `false` | Só ícones; o rótulo das seções some. |
| `width` | `number \| string` | `240` | Largura aberta: dp, `'240px'` ou porcentagem. |
| `collapsedWidth` | `number \| string` | `64` | Largura recolhida. |
| `accessibilityLabel` | `string` | `tempest.sidebar.label` ("Navegação lateral") | Nome do landmark de navegação; vence o catálogo. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma dos rótulos embutidos. |

Cada `SidebarItem` tem `key`, `label`, e opcionalmente `icon`, `badge`, `disabled` e
`href`.

!!! info "Diferença do web"
    `href` **não vira link**: o React Native não tem âncora e o SDK não depende do
    roteador. Ele só alimenta o `match="route"`; a navegação acontece no `onChange`.
    `width` em string entende só `px` e porcentagem.

!!! tip "Rotas tipadas"
    `Sidebar` e `NavigationRail` são genéricos na chave (`K`). Com `typedRoutes` ligado no
    `app.json`, chaves literais em `items` chegam ao `onChange` com o mesmo tipo, e
    `router.push(key)` compila sem `as Href`. Numa lista guardada em constante (ou com
    seções), anote o tipo: `SidebarEntry<Href & string>[]`, como no exemplo. Sem anotação,
    `K` é `string`, como antes.

### Item ativo a partir da rota: `activeNavKey`

`match="route"` usa internamente a mesma regra que `activeNavKey` exporta. Use a função
quando o componente só entende `value` como chave, como o `NavigationRail`:

```tsx
import { activeNavKey } from 'tempest-react-native-sdk/ui';

export const active = activeNavKey('/dashboard/tips/42', ['/dashboard', '/dashboard/tips']);
```

`active` vale `'/dashboard/tips'`: vence a chave **mais longa** que cobre o caminho, em
fronteira de segmento (`/users` cobre `/users/3`, mas não `/users-admin`). Query string,
hash e barra final são ignorados, `/` só fica ativo em `/`, e quando nada casa o retorno é
`''` (nunca `undefined`), pronto para ir direto num `value`.

## `NavigationRail`

Coluna de navegação compacta, com ícone sobre o rótulo, para tablets. O item ativo ganha a
cor de destaque.

```tsx
import { router, usePathname } from 'expo-router';

import { Icon, NavigationRail, activeNavKey } from 'tempest-react-native-sdk/ui';

const KEYS = ['/inbox', '/reports', '/settings'];

export function AppRail() {
  const pathname = usePathname();

  return (
    <NavigationRail
      value={activeNavKey(pathname, KEYS)}
      onChange={(key) => router.push(key)}
      labelVisibility="selected"
      items={[
        { key: '/inbox', label: 'Entrada', icon: <Icon name="inbox" />, badge: '4' },
        { key: '/reports', label: 'Relatórios', icon: <Icon name="chart-column" /> },
        { key: '/settings', label: 'Ajustes', icon: <Icon name="settings" /> },
      ]}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `items` | `NavigationRailItem<K>[]` | — | `key`, `label`, `icon?`, `badge?`, `disabled?`. |
| `value` | `string` | — | Chave do item ativo (obrigatória). |
| `onChange` | `(key: K) => void` | — | Chamado ao tocar um item (obrigatória). |
| `labelVisibility` | `'all' \| 'selected' \| 'none'` | `'all'` | Quais rótulos aparecem. Com `'none'` o rótulo continua sendo o nome acessível. |
| `header` | `ReactNode` | — | Topo da coluna (um FAB, a marca). |
| `footer` | `ReactNode` | — | Base da coluna. |
| `accessibilityLabel` | `string` | `tempest.navigationRail.label` ("Navegação lateral") | Nome do landmark; vence o catálogo. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma dos rótulos embutidos. |

!!! warning "Ícone não herda cor"
    No CSS o ícone herdaria a cor do item ativo; no React Native não. Se quiser o ícone
    ativo colorido, pinte-o você, por exemplo
    `<Icon name="inbox" color={active ? theme.colors.primary : undefined} />`.

!!! info "`NavigationRail` não é barra inferior"
    Ele é vertical. No telefone, a barra inferior é o [`BottomNavigation`](#bottomnavigation)
    (ou o navegador `AppTabs` de `/layouts`); para uma barra de opções horizontal dentro da
    tela, use o [`SegmentedControl`](actions.md#segmentedcontrol).

## `BottomNavigation`

Barra de abas inferior para o telefone, feita para o slot `bottomNav` do
[`AppShell`](layout.md#appshell). Cada item empilha ícone e rótulo; o ativo ganha a cor
de destaque. Use de 3 a 5 itens.

```tsx
import { router, usePathname } from 'expo-router';

import { BottomNavigation, Icon } from 'tempest-react-native-sdk/ui';

export function AppBottomNav() {
  const pathname = usePathname();

  return (
    <BottomNavigation
      match="route"
      value={pathname}
      onChange={(key) => router.push(key)}
      items={[
        { key: '/', label: 'Início', icon: <Icon name="house" /> },
        { key: '/inbox', label: 'Entrada', icon: <Icon name="inbox" />, badge: 4 },
        { key: '/settings', label: 'Ajustes', icon: <Icon name="settings" /> },
      ]}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `items` | `BottomNavigationItem<K>[]` | — | `key`, `label`, `icon?`, `badge?`, `disabled?`, `href?`. O mesmo contrato do `Sidebar`. |
| `value` | `string` | — | Chave do item ativo, ou a rota atual com `match="route"`. |
| `match` | `'key' \| 'route'` | `'key'` | Com `'route'`, acende o item cujo `href` (ou `key`) é o caminho mais longo que cobre `value`. |
| `onChange` | `(key: K) => void` | — | Chamado ao tocar um item habilitado. |
| `showLabels` | `boolean` | `true` | Mostra o rótulo embaixo do ícone. Sem ele, o rótulo continua sendo o nome acessível. |
| `accessibilityLabel` | `string` | `tempest.bottomNavigation.label` ("Navegação principal") | Nome da lista de abas; vence o catálogo. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma dos rótulos embutidos. |

Além disso, aceita as `ViewProps`. Fora do `AppShell`, a barra aplica sozinha os insets de
safe area de baixo e das laterais; dentro do slot `bottomNav`, deixa isso para o shell.

!!! info "Diferença do web"
    O web desenha um `nav` de links com `aria-current="page"`. No nativo a barra é uma
    lista de abas (`tablist`) com cada item `tab` e `selected` no ativo, o que o VoiceOver
    e o TalkBack anunciam como "aba, selecionada, 1 de 3". `href` não vira link: ele só
    alimenta `match="route"`, e a navegação é sua, no `onChange`. Na web, as setas,
    `Home` e `End` movem o foco entre as abas.

!!! warning "Ícone não herda cor"
    Como no `NavigationRail`, pinte você o ícone do item ativo se quiser que ele acompanhe
    a cor de destaque.

## `Tabs`

Abas de **conteúdo** dentro de uma tela (não mexem em rota). Só o painel ativo fica
montado. Quando as abas não cabem, a lista rola na horizontal e a aba ativa é trazida para
a vista.

```tsx
import { useState } from 'react';

import { Tabs, ThemedText } from 'tempest-react-native-sdk/ui';

export function OrderTabs() {
  const [tab, setTab] = useState('info');

  return (
    <Tabs
      activeId={tab}
      onChange={setTab}
      variant="pill"
      items={[
        { id: 'info', label: 'Dados', content: <ThemedText>Dados do pedido</ThemedText> },
        { id: 'items', label: 'Itens', content: 'Lista de itens' },
        { id: 'audit', label: 'Histórico', content: 'Sem eventos', disabled: true },
      ]}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `items` | `TabItem[]` | — | `id`, `label`, `content`, `disabled?`. |
| `activeId` | `string` | — | Aba ativa (modo controlado). |
| `defaultId` | `string` | primeira habilitada | Aba inicial (modo não controlado). |
| `onChange` | `(id: string) => void` | — | Chamado ao trocar de aba. |
| `variant` | `'underline' \| 'pill'` | `'underline'` | Visual. |
| `activation` | `'automatic' \| 'manual'` | `'automatic'` | Navegação por setas na web; sem efeito no toque. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da raiz. |
| `testID` | `string` | — | ID de teste. |

!!! tip "Estado do painel"
    Como só o painel ativo é montado, um campo digitado numa aba é perdido ao trocar.
    Guarde o estado acima do `Tabs` (no pai, num form provider ou numa store).

!!! info "`Tabs` × `AppTabs`"
    `Tabs` troca conteúdo dentro da mesma tela. Para abas que são **rotas** (a barra
    principal do app), use `AppTabs` de `/layouts`.

## `SegmentedControl`

Faixa de opções mutuamente exclusivas para alternar a visão de uma lista (Dia/Semana/Mês)
ou servir de barra inferior do `AppShell`. Referência completa em
[Ações → `SegmentedControl`](actions.md#segmentedcontrol).

## `Stepper`

Indicador linear de etapas: as anteriores a `current` aparecem concluídas, a de `current`
ativa e as seguintes pendentes.

```tsx
import { Stepper } from 'tempest-react-native-sdk/ui';

export function CheckoutProgress({ step }: { step: number }) {
  return (
    <Stepper
      current={step}
      steps={[
        { label: 'Carrinho' },
        { label: 'Entrega', description: 'Endereço e prazo' },
        { label: 'Pagamento' },
      ]}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `steps` | `StepItem[]` | — | `label` e `description?`. |
| `current` | `number` | — | Índice (base 0) da etapa ativa. |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Direção. |
| `onStepClick` | `(index: number) => void` | — | Torna cada etapa tocável. Sem ele, é só indicador. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da raiz. |

!!! info "Abaixo de 640dp fica vertical"
    Um `Stepper` horizontal numa janela menor que `sm` (640dp) passa para o layout vertical,
    para os rótulos não espremerem em colunas estreitas. Num telefone em retrato, conte
    com o vertical.

!!! warning "`onStepClick` pula etapas"
    O default sem clique é proposital: num fluxo com validação, pular para frente ignora
    as travas. Se precisa de travas, use o `Wizard`.

## `Wizard`

Fluxo em etapas completo: o `Stepper` no topo, o corpo de **uma** etapa por vez e os botões
Voltar/Avançar respeitando a validação de cada etapa (inclusive assíncrona).

```tsx
import { useState } from 'react';

import { Input, ThemedText, Wizard, useToast } from 'tempest-react-native-sdk/ui';

export function SignUpWizard() {
  const toast = useToast();
  const [name, setName] = useState('');

  return (
    <Wizard
      onComplete={async () => {
        await new Promise((resolve) => setTimeout(resolve, 500));
        toast.success('Conta criada!');
      }}
      steps={[
        {
          id: 'name',
          label: 'Nome',
          validate: () => name.trim().length > 1,
          content: <Input label="Seu nome" value={name} onChangeText={setName} />,
        },
        {
          id: 'photo',
          label: 'Foto',
          optional: true,
          content: (controls) => (
            <ThemedText onPress={() => void controls.next()}>Pular esta etapa</ThemedText>
          ),
        },
        { id: 'review', label: 'Revisão', content: <ThemedText>Tudo certo, {name}?</ThemedText> },
      ]}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `steps` | `WizardStep[]` | — | `id`, `label`, `description?`, `content`, `validate?`, `optional?`. |
| `activeIndex` | `number` | — | Etapa ativa (modo controlado). |
| `defaultActiveIndex` | `number` | `0` | Etapa inicial (não controlado). |
| `onStepChange` | `(index, step) => void` | — | Chamado a cada mudança de etapa. |
| `onComplete` | `() => void \| Promise<void>` | — | Chamado quando a última etapa passa na validação. |
| `nextLabel` / `backLabel` / `finishLabel` | `string` | `tempest.wizard.next` / `.back` / `.finish` | Rótulos dos botões; vencem o catálogo. |
| `optionalLabel` | `string` | `tempest.wizard.optional` ("(opcional)") | Sufixo na descrição das etapas opcionais. |
| `clickableSteps` | `boolean` | `false` | Deixa tocar o indicador. Pular para frente valida cada etapa no meio. |
| `renderActions` | `(controls: WizardControls) => ReactNode` | — | Substitui a fileira de botões. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma dos rótulos embutidos (`en`/`en-*` para inglês); pula o catálogo. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da raiz. |

`content` pode ser uma função que recebe `WizardControls` (`activeIndex`, `step`,
`validating`, `isFirst`, `isLast`, `next()`, `back()`, `goTo(index)`), útil para um link
"pular" dentro da etapa. O mesmo objeto chega em `renderActions`.

!!! tip "`validate` pode ser assíncrono"
    Enquanto a promessa de `validate` (ou de `onComplete`) roda, o Avançar fica desabilitado
    com um `Spinner` ao lado do rótulo. Um `validate` que lança erro conta como "não pode
    avançar", e voltar cancela qualquer transição pendente.

!!! warning "Só a etapa ativa fica montada"
    Como no `Tabs`, o que foi digitado numa etapa se perde ao sair dela se o estado morar
    dentro do corpo. No exemplo, `name` vive no componente pai.

!!! info "Diferença do web"
    O `Button` nativo não tem a prop `loading`; por isso o estado pendente desabilita o
    botão e mostra o `Spinner` como `leftIcon`. Os rótulos vêm da prop `locale` ou, sem
    ela, do idioma do `I18nProvider`.

## `Pagination`

Controles de paginação numérica: resumo ("240 resultados"), setas anterior/próxima,
números com `…` e, opcionalmente, o tamanho da página.

```tsx
import { useState } from 'react';

import { Pagination } from 'tempest-react-native-sdk/ui';

export function OrdersPager() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  return (
    <Pagination
      page={page}
      totalPages={Math.ceil(240 / pageSize)}
      totalItems={240}
      onPageChange={setPage}
      pageSize={pageSize}
      onPageSizeChange={(size) => {
        setPageSize(size);
        setPage(1);
      }}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `page` | `number` | — | Página atual (base 1). |
| `totalPages` | `number` | — | Total de páginas. |
| `onPageChange` | `(page: number) => void` | — | Chamado com a nova página. |
| `totalItems` | `number` | — | Com ele, o resumo vira "N resultados"; sem ele, "Página X de Y". |
| `pageSize` | `number` | — | Tamanho atual; entra na lista de opções se não estiver lá. |
| `onPageSizeChange` | `(size: number) => void` | — | Mostra o seletor de tamanho. |
| `pageSizeOptions` | `number[]` | `[10, 25, 50, 100]` | Tamanhos oferecidos. |
| `siblingCount` | `number` | `3` | Páginas mantidas em volta da atual (cerca de `siblingCount + 4` botões). |
| `compactOnMobile` | `boolean` | `true` | Abaixo de 640dp mostra só `‹` / `›` e o resumo. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma dos textos `tempest.pagination.*` (`en`/`en-*` para inglês); pula o catálogo. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da raiz. |

Com uma página só e sem `onPageSizeChange`, o componente não renderiza nada.

!!! tip "App mobile-first"
    O default `compactOnMobile` esconde os números e o seletor de tamanho no telefone.
    Num app pensado para o celular, passe `compactOnMobile={false}`: os números ficam e
    rolam na horizontal.

!!! info "Diferença do web"
    Não existe `<select>` no nativo: o seletor de tamanho é uma fileira de chips de rádio
    rotulados "25 / página". Para listas longas no celular, considere rolagem infinita com
    `FlatList` em vez de paginação.

## O que não existe no nativo

| Web | No nativo |
| --- | --- |
| `Navbar` | Use `AppBar`. |
| `Breadcrumbs` | Não se aplica: no mobile a navegação é por pilha com botão voltar. |
| `NavigationMenu` / `Menubar` | Não se aplica: use Expo Router (`AppTabs`, stack) e `DropdownMenu`. |

## Recapitulando

- `AppBar` é a barra do topo; passe `onBack={router.back}` para ter o voltar.
- `Sidebar` e `NavigationRail` são para janelas largas; combine com `Show`/`AppShell` e
  acenda o item com `match="route"` ou `activeNavKey(usePathname(), keys)`.
- `BottomNavigation` é a barra inferior do telefone, no slot `bottomNav` do `AppShell`,
  com a mesma lista de itens do `Sidebar`.
- `Tabs` e `SegmentedControl` trocam conteúdo dentro da tela; abas de rota são o `AppTabs`.
- `Stepper` só mostra o progresso; `Wizard` conduz o fluxo com validação por etapa.
- `Pagination` traz resumo, números e tamanho de página, compacta no telefone por padrão.
- Nenhum deles navega sozinho: o roteamento é do seu código.
