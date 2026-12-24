# Layout

Os blocos que dão **estrutura** a uma tela: a moldura do app, a página com cabeçalho, as
pilhas e grades, espaçadores, safe area e a troca de layout por largura de janela. Os
primitivos vêm de `tempest-react-native-sdk/ui`; as peças ligadas ao Expo Router (a barra
de abas e a tela com safe area e rolagem) vêm de `tempest-react-native-sdk/layouts`:

```tsx
import { AppShell, Page, Stack } from 'tempest-react-native-sdk/ui';
import { AppTabs, KeyboardAwareScreen, ScreenLayout } from 'tempest-react-native-sdk/layouts';
```

Nenhum dos dois pede peer além das obrigatórias. O passo a passo com `AppTabs` e
`ScreenLayout` está no tutorial [Abas e layouts](../tutorial/layouts.md); aqui fica a
referência.

!!! info "Breakpoints iguais aos do web"
    `xs` 480, `sm` 640, `md` 768, `lg` 1024, `xl` 1280 e `2xl` 1536, medidos em dp na
    largura da **janela** (`useWindowDimensions`), então acompanham rotação, tela dividida
    e redimensionamento na web. "Mobile" é abaixo de `md`, "tablet" de `md` a `lg` e
    "desktop" de `lg` para cima.

## `AppShell`

A moldura do app: barra do topo, navegação lateral **ou** barra inferior, conteúdo e
rodapé. No telefone a lateral some e a barra inferior aparece; a partir de
`sidebarBreakpoint` é o contrário.

```tsx
import { useState } from 'react';

import {
  AppBar,
  AppShell,
  BottomNavigation,
  Page,
  Sidebar,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

const SECTIONS = [
  { key: 'home', label: 'Início' },
  { key: 'orders', label: 'Pedidos' },
];

export default function DashboardScreen() {
  const [section, setSection] = useState('home');

  return (
    <AppShell
      navbar={<AppBar title="Painel" />}
      sidebar={<Sidebar items={SECTIONS} value={section} onChange={setSection} />}
      bottomNav={<BottomNavigation items={SECTIONS} value={section} onChange={setSection} />}>
      <Page title={section === 'home' ? 'Início' : 'Pedidos'}>
        <ThemedText>Conteúdo da seção.</ThemedText>
      </Page>
    </AppShell>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `navbar` | `ReactNode` | — | Barra do topo (`AppBar`). Aparece sempre. |
| `sidebar` | `ReactNode` | — | Navegação lateral (`Sidebar`, `NavigationRail`). Só a partir de `sidebarBreakpoint`. |
| `bottomNav` | `ReactNode` | — | Barra inferior (`BottomNavigation`). Só abaixo de `sidebarBreakpoint`. |
| `footer` | `ReactNode` | — | Rodapé depois do conteúdo, com papel `contentinfo`. |
| `sidebarBreakpoint` | `'sm' \| 'md' \| 'lg' \| 'xl'` | `'md'` | Largura em que a lateral substitui a barra inferior. |
| `children` | `ReactNode` | — | O conteúdo, com papel `main`. |

Além disso, aceita as `ViewProps`.

!!! info "Diferença do web"
    O web publica a altura da barra inferior numa variável CSS; no nativo não há documento,
    então o próprio shell aplica os insets de safe area na lateral, no rodapé e na barra
    inferior. O shell **não lê nem dirige o Expo Router**: passe o item ativo e os handlers
    para a navegação que você colocar nos slots.

O `Sidebar` e o [`BottomNavigation`](navigation.md#bottomnavigation) recebem a mesma
lista de itens (`key`, `label`, `icon`, `badge`, `href`), então uma lista só alimenta os
dois. Dentro do slot, o `BottomNavigation` não repete o inset do rodapé, que o shell já
aplica.

## `Page`

O invólucro de uma tela: cabeçalho de nível 1 (`eyebrow`, `title`, `description`,
`actions`), uma fileira opcional de ferramentas, o conteúdo e um rodapé opcional.

```tsx
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { Button, Page, SearchBar, ThemedText } from 'tempest-react-native-sdk/ui';

export default function OrdersScreen() {
  const [query, setQuery] = useState('');

  return (
    <ScrollView>
      <Page
        eyebrow="Vendas"
        title="Pedidos"
        description="Acompanhe e filtre seus pedidos"
        actions={<Button label="Novo" size="sm" />}
        toolbar={<SearchBar value={query} onChange={setQuery} placeholder="Buscar pedido" />}
        footer="Atualizado agora há pouco">
        <ThemedText>Lista de pedidos</ThemedText>
      </Page>
    </ScrollView>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `title` | `ReactNode` | — | Título, anunciado como cabeçalho de nível 1. |
| `eyebrow` | `ReactNode` | — | Rótulo curto acima do título. |
| `description` | `ReactNode` | — | Texto de apoio. |
| `actions` | `ReactNode` | — | Ações à direita do cabeçalho. |
| `toolbar` | `ReactNode` | — | Fileira abaixo do cabeçalho (busca, filtros). |
| `footer` | `ReactNode` | — | Rodapé da página. |
| `padded` | `boolean` | `true` | Espaçamento interno. |
| `as` | `'main' \| 'div'` | `'main'` (`'div'` dentro do `AppShell`) | Papel de acessibilidade da raiz. |

!!! warning "`Page` não rola sozinha"
    Coloque-a num `ScrollView` (como no exemplo) ou num [`ScreenLayout`](#screenlayout)
    quando o conteúdo puder passar da tela.

## `SectionHeader`

O cabeçalho de uma tela ou de uma seção: `eyebrow`, título, descrição e ações. É o que a
`Page` usa por dentro. Não renderiza nada quando todos os slots estão vazios.

```tsx
import { Badge, Button, SectionHeader } from 'tempest-react-native-sdk/ui';

export function TeamHeader() {
  return (
    <SectionHeader
      level={2}
      eyebrow={<Badge label="Beta" variant="primary" />}
      title="Equipe"
      description="Quem tem acesso a este projeto"
      actions={<Button label="Convidar" size="sm" variant="secondary" />}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `title` | `ReactNode` | — | Título, com `accessibilityRole="header"`. |
| `eyebrow` | `ReactNode` | — | Rótulo acima do título. Elemento (um `Badge`) renderiza como está. |
| `description` | `ReactNode` | — | Texto abaixo do título. |
| `actions` | `ReactNode` | — | Slot à direita. |
| `level` | `1` a `6` | `2` | Nível semântico (`aria-level`); não muda o visual. |
| `align` | `'start' \| 'center'` | `'start'` | Alinhamento do bloco de texto. |
| `id` | `string` | — | `nativeID` do título. |
| `style` / `testID` | — | — | Estilo e ID de teste. |

!!! info "Diferença do web"
    O wrapper `Section` do web (que liga `aria-labelledby` ao título) não foi portado: o
    React Native não tem essa ligação por id. Use o `SectionHeader` direto.

## `Container`

Contêiner horizontal de página: centralizado, com largura máxima pelo `size` e padding
lateral que cresce com a janela (16dp no telefone, 24dp a partir de 768, 32dp a partir de
1024).

```tsx
import { Container, ThemedText } from 'tempest-react-native-sdk/ui';

export function NarrowContent() {
  return (
    <Container size="md">
      <ThemedText>Texto com largura confortável de leitura no tablet.</ThemedText>
    </Container>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `size` | `'sm' \| 'md' \| 'lg' \| 'xl' \| 'full'` | `'lg'` | Largura máxima: 640, 768, 1024, 1280 ou sem limite. |

Aceita todas as `ViewProps`. Texto solto nos `children` vira `Text` do tema.

## `Stack`

Pilha flex vertical ou horizontal, com `gap` na escala de 4dp. `direction` e `gap` aceitam
um valor por tipo de aparelho.

```tsx
import { Button, Stack } from 'tempest-react-native-sdk/ui';

export function FormButtons() {
  return (
    <Stack
      direction={{ mobile: 'vertical', tablet: 'horizontal' }}
      gap={3}
      justify="end"
      align="stretch">
      <Button label="Cancelar" variant="secondary" />
      <Button label="Salvar" />
    </Stack>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `direction` | `ResponsiveValue<'vertical' \| 'horizontal'>` | `'vertical'` | Direção. |
| `gap` | `ResponsiveValue<number \| string>` | `2` (8dp) | Número = passos de 4dp; string = `'24px'` ou `'1.5rem'`. |
| `align` | `'start' \| 'center' \| 'end' \| 'stretch'` | — | `alignItems`. |
| `justify` | `'start' \| 'center' \| 'end' \| 'between'` | — | `justifyContent`. |
| `wrap` | `boolean` | `false` | Quebra de linha. |

Aceita todas as `ViewProps`. `<Stack>Total: {n}</Stack>` funciona: texto solto vira `Text`.

!!! warning "`gap` numérico é escala, não pixel"
    `gap={6}` são **24dp**. Em desenvolvimento, um número acima de 12 (48dp) gera um aviso
    único, porque quase sempre é um valor em pixel escrito por reflexo. Para pixel de
    propósito, passe `gap="24px"`. Unidades como `%`, `vh` e `calc()` não existem no
    nativo e resultam em gap nenhum.

### `ResponsiveValue`

`ResponsiveValue<T>` é `T` ou `{ mobile?: T; tablet?: T; desktop?: T }`. `mobile` é a
base e os maiores herdam para cima: `{ mobile: 1, desktop: 3 }` dá 1 no telefone e no
tablet e 3 no desktop. O tipo é exportado para você tipar as suas próprias props.

## `Grid`

Grade de colunas. Como o React Native não tem CSS grid, os filhos são distribuídos em
linhas de `columns` células com peso flex; a última linha é completada com células vazias
para manter a largura.

```tsx
import { Card, For, Grid, ThemedText } from 'tempest-react-native-sdk/ui';

const STATS = ['Pedidos', 'Clientes', 'Receita', 'Ticket médio'];

export function StatsGrid() {
  return (
    <Grid columns={{ mobile: 2, desktop: 4 }} gap={3}>
      <For each={STATS}>
        {(label) => (
          <Card>
            <ThemedText>{label}</ThemedText>
          </Card>
        )}
      </For>
    </Grid>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `columns` | `ResponsiveValue<number \| string>` | `2` | Número de colunas ou um template (`'1fr 2fr'`, `'repeat(auto-fill, minmax(160px, 1fr))'`). |
| `gap` | `ResponsiveValue<number \| string>` | `4` (16dp) | Mesma regra do `Stack`. |

!!! note "Por que `Stack` usa `2` e `Grid` usa `4`"
    São os padrões do web (`Stack` `gap = 2`, `Grid` `gap = 4`): uma pilha junta itens de
    um mesmo grupo, uma grade separa cartões. Passe `gap` para igualar os dois.

!!! info "Diferença do web"
    Cada item ocupa uma célula (sem `span`). O template em string é aproximado por pesos
    flex; `repeat(auto-fill | auto-fit, minmax(Npx, 1fr))` é resolvido contra a largura
    medida da grade. Arrays, `Fragment`s e `For` viram uma célula por item; outro
    componente que devolve vários elementos ocupa uma célula só.

!!! warning "Mudar o número de colunas remonta as células"
    Ao girar o aparelho e passar de 2 para 4 colunas, as células são remontadas: estado de
    campo dentro delas é perdido. Guarde-o fora da grade.

## `Divider`

Linha de separação: horizontal entre blocos (com espaçamento vertical pelo `spacing`) ou
vertical entre itens de uma linha. Com `label`, a linha se divide em volta do texto.

```tsx
import { View } from 'react-native';
import { Divider, ThemedText } from 'tempest-react-native-sdk/ui';

export function Sections() {
  return (
    <>
      <ThemedText>Dados pessoais</ThemedText>
      <Divider spacing="lg" />
      <ThemedText>Endereço</ThemedText>
      <Divider label="ou" />
      <Divider variant="dashed" label="Opcional" align="start" />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <ThemedText>Editar</ThemedText>
        <Divider orientation="vertical" spacing="sm" />
        <ThemedText>Excluir</ThemedText>
      </View>
    </>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Direção. A vertical estica na altura da linha. |
| `variant` | `'solid' \| 'dashed'` | `'solid'` | Estilo da linha; `dashed` usa `borderStrong`. |
| `label` | `ReactNode` | — | Texto ou nó entre duas linhas (só horizontal). |
| `align` | `'start' \| 'center' \| 'end'` | `'center'` | Posição do `label`. |
| `spacing` | `'none' \| 'sm' \| 'md' \| 'lg'` | `'md'` | Margem dos dois lados da linha (vertical quando horizontal, e vice-versa). |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da linha (do contêiner, com `label`). |
| `testID` | `string` | — | ID de teste. |

Acessibilidade: `role="separator"` com `aria-orientation`, que o react-native-web vira um
separador de verdade. No iOS e no Android a linha não recebe foco, então o leitor de tela a
pula; um `label` é lido como texto.

!!! info "Diferença do web"
    Mesma API do web, com `spacing` a mais. Não há `dotted`.

## `Spacer`

Espaçador flex que empurra os irmãos para as pontas de um contêiner flex. É um
`<View style={{ flex: 1 }} />` tipado e escondido do leitor de tela.

```tsx
import { View } from 'react-native';

import { Button, Spacer } from 'tempest-react-native-sdk/ui';

export function Toolbar() {
  return (
    <View style={{ flexDirection: 'row' }}>
      <Button label="Cancelar" variant="ghost" />
      <Spacer />
      <Button label="Salvar" />
    </View>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `axis` | `'both' \| 'x' \| 'y'` | `'both'` | Eixo em que cresce. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo extra. |

## `Center`

Centraliza os filhos na horizontal, na vertical ou nos dois. Para centralizar na vertical,
dê uma `minHeight` (ou um pai com altura).

```tsx
import { Center, Spinner } from 'tempest-react-native-sdk/ui';

export function LoadingBlock() {
  return (
    <Center minHeight={240}>
      <Spinner label="Carregando" />
    </Center>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `axis` | `'both' \| 'horizontal' \| 'vertical'` | `'both'` | Eixo. |
| `minHeight` | `DimensionValue` | — | Número em dp, `'%'` ou `'auto'`. |
| `fullWidth` | `boolean` | `true` | Ocupa toda a largura do pai. |

!!! info "Diferença do web"
    `minHeight` não entende unidades CSS como `'100vh'`; use `flex: 1` no pai ou
    `useWindowDimensions().height`.

## `AspectRatio`

Mantém uma proporção fixa para mídia. A caixa ocupa toda a largura do pai e estica cada
filho direto para 100% de largura e altura.

```tsx
import { AspectRatio, Image } from 'tempest-react-native-sdk/ui';

export function Cover({ url }: { url: string }) {
  return (
    <AspectRatio ratio={16 / 9}>
      <Image src={url} alt="Capa do curso" contentFit="cover" />
    </AspectRatio>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `ratio` | `number` | `16 / 9` | Largura ÷ altura. Valores não positivos voltam ao default. |

!!! tip "Imagem nativa não tem tamanho até carregar"
    No Android e no iOS, uma imagem remota começa com tamanho zero. `AspectRatio` resolve:
    ela reserva o espaço antes do carregamento, sem pulo de layout.

## `SafeArea`

Aplica os insets de safe area (notch, barra de status, indicador de home, barra de
navegação do Android) como padding nas bordas escolhidas.

```tsx
import { AppBar, SafeArea } from 'tempest-react-native-sdk/ui';

export function TopBar() {
  return (
    <SafeArea edges={['left', 'right']}>
      <AppBar title="Perfil" safeArea={false} />
    </SafeArea>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `edges` | `SafeAreaEdge[]` | as quatro | `'top' \| 'right' \| 'bottom' \| 'left'`. |
| `inline` | `boolean` | — | Aceito por paridade (no web é `display: contents`); sem efeito. |

Aceita as `ViewProps`. Precisa de um `SafeAreaProvider` acima, que o `TempestProvider` e o
Expo Router já montam. Na web sob o Expo Router os insets são zero.

## `Show` e `Hide`

Renderizam os filhos só quando a largura da janela casa com a condição. `Hide` é o
inverso de `Show`.

```tsx
import { Hide, Show, Sidebar, ThemedText } from 'tempest-react-native-sdk/ui';

export function ResponsiveNav() {
  return (
    <>
      <Show above="md">
        <Sidebar items={[{ key: 'home', label: 'Início' }]} value="home" />
      </Show>
      <Hide above="md">
        <ThemedText>Use as abas abaixo para navegar.</ThemedText>
      </Hide>
      <Show only={['lg', 'xl', '2xl']}>
        <ThemedText>Visível só em janelas grandes.</ThemedText>
      </Show>
    </>
  );
}
```

| Prop | Tipo | Descrição |
| --- | --- | --- |
| `above` | `Breakpoint` | Largura `>=` o breakpoint. |
| `below` | `Breakpoint` | Largura `<` o breakpoint. |
| `only` | `Breakpoint \| Breakpoint[]` | Só nesses breakpoints; vence `above`/`below`. |

`Breakpoint` é `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl' \| '2xl'`, exportado de `/ui` (e de
`/hooks`). Para ler a largura no código, use `useBreakpoint` de
`tempest-react-native-sdk/hooks`: é a mesma implementação que o `Show`, o `Hide`, o `Stack`
e o `Grid` leem, então tudo troca na mesma largura.

!!! tip "Esconder não é desmontar só visualmente"
    `Show`/`Hide` **desmontam** os filhos, não os escondem com estilo. Estado interno se
    perde ao cruzar o breakpoint (rotação, tela dividida).

## `AppTabs`

O navegador de abas do Expo Router, de `tempest-react-native-sdk/layouts`. No Android e no
iOS desenha uma barra flutuante em formato de pílula embaixo; na web, um cabeçalho no topo
com a marca e as abas. Use no `_layout.tsx` de um grupo.

```tsx title="src/app/(tabs)/_layout.tsx"
import { AppTabs, type AppTabItem } from 'tempest-react-native-sdk/layouts';
import { Icon } from 'tempest-react-native-sdk/ui';

const TABS: AppTabItem[] = [
  {
    name: 'index',
    href: '/',
    label: 'Início',
    renderIcon: ({ color, size }) => <Icon name="house" color={color} size={size} />,
  },
  {
    name: 'settings',
    href: '/settings',
    label: 'Ajustes',
    renderIcon: ({ color, size }) => <Icon name="settings" color={color} size={size} />,
  },
];

export default function TabsLayout() {
  return <AppTabs tabs={TABS} brandName="Meu app" />;
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `tabs` | `AppTabItem[]` | — | `name` (rota no grupo), `href`, `label`, `renderIcon({ color, size, focused })`. |
| `brandName` | `string` | — | **Só web**: marca no cabeçalho em janelas largas; sem ela, o cabeçalho não mostra marca. |
| `webHeaderRight` | `ReactNode` | — | **Só web**: ações no fim do cabeçalho. |

!!! info "Props só da web"
    Na web, sem `brandName`, o cabeçalho começa direto nas abas (até a versão anterior ele
    mostrava `'Tempest SDK'`). No Android e no iOS as duas props web são ignoradas, então o
    mesmo `_layout.tsx` serve todas as plataformas.

!!! info "`AppTabs` ou `BottomNavigation`?"
    `AppTabs` é um **navegador** do Expo Router (rotas + layout): cada aba é uma rota do
    grupo. O [`BottomNavigation`](navigation.md#bottomnavigation) é o componente de itens
    e valor do web, para o slot `bottomNav` do `AppShell` ou qualquer barra que você
    controla. O ícone do `AppTabs` é desenhado só na barra nativa; a web mostra apenas os
    rótulos.

## `ScreenLayout`

A tela padrão de `/layouts`: `SafeAreaView` com as bordas escolhidas, rolagem opcional
(com `keyboardShouldPersistTaps="handled"`) e padding interno. Para o formulário subir com
o teclado, envolva-a no [`KeyboardAwareScreen`](#keyboardawarescreen).

```tsx title="src/app/(tabs)/settings.tsx"
import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
import { SectionHeader, Switch } from 'tempest-react-native-sdk/ui';

export default function SettingsScreen() {
  return (
    <ScreenLayout edges={['top', 'left', 'right']}>
      <SectionHeader level={1} title="Ajustes" />
      <Switch label="Notificações" defaultChecked />
    </ScreenLayout>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `scrollable` | `boolean` | `true` | Envolve o conteúdo num `ScrollView`. |
| `padded` | `boolean` | `true` | Padding interno. |
| `edges` | `Edge[]` | `['top', 'left', 'right', 'bottom']` | Bordas com safe area. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do `SafeAreaView`. |
| `contentContainerStyle` | `StyleProp<ViewStyle>` | — | Estilo da view interna do conteúdo. |

!!! tip "Dentro do `AppTabs`, tire o `bottom`"
    A barra de abas nativa já aplica o inset de baixo. Numa aba, passe
    `edges={['top', 'left', 'right']}` para não somar o espaço duas vezes.

## `KeyboardAwareScreen`

Mantém um formulário acima do teclado virtual: um `KeyboardAvoidingView` com `flex: 1` e
`behavior="padding"` no iOS **e** no Android, como recomenda o guia de teclado do Expo (no
iOS o teclado cobre o app; no Android os apps Expo são edge-to-edge, então a janela não
encolhe mais sozinha). Na web é uma `View` com `flex: 1`: o navegador já redimensiona.

```tsx title="src/app/cadastro.tsx"
import { KeyboardAwareScreen, ScreenLayout } from 'tempest-react-native-sdk/layouts';
import { Button, Input } from 'tempest-react-native-sdk/ui';

export default function SignUpScreen() {
  return (
    <KeyboardAwareScreen>
      <ScreenLayout>
        <Input label="Nome" />
        <Input label="E-mail" keyboardType="email-address" autoCapitalize="none" />
        <Input label="Observações" multiline />
        <Button label="Enviar" />
      </ScreenLayout>
    </KeyboardAwareScreen>
  );
}
```

Com o teclado aberto, a tela encolhe e o `ScrollView` do `ScreenLayout` rola até o último
campo. Serve igual em volta de um `AuthPage` ou de um `Chat`.

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `behavior` | `'padding' \| 'height' \| 'position'` | `'padding'` | Como a tela abre espaço para o teclado. |
| `keyboardVerticalOffset` | `number` | `0` | Altura do que fica acima da tela, como o header da navegação (`useHeaderHeight()`). |
| `enabled` | `boolean` | `true` | Desliga o ajuste sem desmontar. |
| `style` | `StyleProp<ViewStyle>` | — | Somado ao `flex: 1`. |

Além disso, aceita as `ViewProps`.

!!! warning "Não combine com `softwareKeyboardLayoutMode: "pan"`"
    Com `pan` no `app.json`, o Android desloca a janela e o `padding` sobe o conteúdo de
    novo: o campo sobe duas vezes.

## `BootScreen`

Tela cheia com o fundo do tema e um `Spinner` centralizado, para mostrar enquanto o app
inicializa (por exemplo, enquanto as preferências são lidas do storage).

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';

import { BootScreen } from 'tempest-react-native-sdk/layouts';

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 300);
    return () => clearTimeout(timer);
  }, []);

  if (!ready) return <BootScreen label="Preparando o app" />;
  return <Stack />;
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `label` | `string` | "Carregando" (`tempest.bootScreen.label`) | Nome acessível do indicador. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma do `label` padrão. Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `style` / `testID` | — | — | Estilo e ID de teste do contêiner. |

!!! info "Splash nativo"
    No Android e no iOS, o splash do `expo-splash-screen` normalmente cobre esta tela:
    chame `SplashScreen.preventAutoHideAsync()` no escopo do módulo do `_layout.tsx` raiz e
    `SplashScreen.hide()` quando o app estiver pronto. Na web não há splash nativo, então o
    `BootScreen` é o que o usuário vê.

## O que não existe no nativo

| Web | No nativo |
| --- | --- |
| `Footer` | Não se aplica: rodapé de site. Use o slot `footer` do `AppShell`/`Page`. |
| `ScrollArea` | Não se aplica: `ScrollView`/`FlatList` já rolam nativamente. |
| `Resizable` | Não se aplica: painéis redimensionáveis por ponteiro. |
| `Section` | Use `SectionHeader`. |

## Recapitulando

- `AppShell` troca lateral por barra inferior em `md`; ele não navega, só emoldura.
- `Page` e `SectionHeader` dão o cabeçalho; `Page` não rola, ponha num `ScrollView` ou
  `ScreenLayout`.
- `Container`, `Stack`, `Grid`, `Spacer`, `Center` e `AspectRatio` são os primitivos; `gap`
  numérico conta passos de 4dp e `ResponsiveValue` muda o valor por aparelho.
- `SafeArea`, `Show` e `Hide` cuidam de insets e breakpoints.
- `/layouts` traz `AppTabs` (abas por rota, com `brandName` opcional na web), `ScreenLayout` e
  `BootScreen`.
