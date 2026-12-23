# Dados

Componentes de **dados** apresentam coleções — várias entidades do mesmo tipo — de um
jeito legível num celular. A escolha depende de _quantos_ itens existem e de _como_ a
pessoa os percorre: rolar uma lista curta (`DataList`), rolar milhares de linhas sem
travar (`VirtualList`), abrir seções sob demanda (`Accordion`), seguir eventos no tempo
(`Timeline`), mover cards entre colunas (`Kanban`) ou filtrar o que aparece
(`FilterBar`).

Tudo nesta página vem do subpath `/ui`:

```tsx
import { DataList, VirtualList, FilterBar } from 'tempest-react-native-sdk/ui';
```

O `/ui` não pede peer opcional. Duas peças usam peers que **já são obrigatórias** na raiz
do SDK: `Sparkline` desenha com `react-native-svg` e o arraste do `Kanban` usa
`react-native-gesture-handler`. Se o seu app ainda não tem as duas:

```bash
npx expo install react-native-svg react-native-gesture-handler
```

Para buscar os dados de uma API antes de exibir, veja o tutorial
[Dados com /http e /query](../tutorial/data.md).

| Componente | Use para | Volume típico |
| --- | --- | --- |
| `DataList` | Lista tipada, com painel expansível opcional | dezenas a poucas centenas |
| `VirtualList` | Milhares de linhas de altura fixa | 500+ itens |
| `ListTile` / `ListSection` | Linhas de ajustes e menus, agrupadas em cartão | qualquer |
| `Accordion` | Seções expansíveis (FAQ, detalhes) | poucas seções |
| `DescriptionList` | Pares rótulo → valor de um registro | poucos pares |
| `Timeline` | Sequência de eventos no tempo | qualquer |
| `TreeView` | Hierarquia navegável (categorias, permissões) | dezenas a centenas |
| `BarList` | Distribuição ranqueada (usuários por plano) | até ~10 linhas |
| `Sparkline` | Forma de uma série ao lado do número | 5 a ~100 pontos |
| `Masonry` | Cards de altura desigual em colunas | dezenas |
| `Markdown` / `CodeBlock` | Texto rico e trechos de código | qualquer |
| `Kanban` | Cards em colunas, reordenáveis | dezenas de cards |
| `Transfer` | Escolher um subconjunto de um catálogo | dezenas |
| `Scheduler` | Agenda de eventos numa grade de horários | dias a uma semana |
| `Carousel` | Um slide por vez, com setas e pontos | poucos slides |
| `FilterBar` / `FilterPanel` | Filtrar a coleção, local ou no servidor | qualquer |

!!! info "Diferença do web: não existe `Table`, `DataTable` nem `VirtualTable`"
    Uma tabela com colunas não cabe na largura de um celular. No nativo cada linha vira
    um item de lista: `Table` e `DataTable` viram [`DataList`](#datalist) (com
    `renderExpanded` e [`formatCell`](#formatcell) no lugar da linha expansível e do
    `format` de coluna) e `VirtualTable` vira [`VirtualList`](#virtuallist). A
    filtragem que o `DataTable` fazia sozinho fica com
    [`FilterBar` + `applyFilters`](#filtros).

## `DataList`

Lista genérica e tipada: você passa os `items` e diz como desenhar cada um em
`renderItem`. Todos os itens são renderizados de uma vez (como o `<ul>` do web), então é
para coleções de tamanho moderado. Texto puro devolvido por `renderItem` já vira um
`Text` com as cores do tema.

```tsx
import { DataList, EmptyState } from 'tempest-react-native-sdk/ui';

type Pedido = { id: string; cliente: string; total: number; latenciaMs: number };

const PEDIDOS: Pedido[] = [
  { id: 'p1', cliente: 'Ada', total: 120.5, latenciaMs: 4321 },
  { id: 'p2', cliente: 'Grace', total: 89, latenciaMs: 980 },
];

export function PedidosScreen() {
  return (
    <DataList
      items={PEDIDOS}
      keyExtractor={(pedido) => pedido.id}
      renderItem={(pedido) => `${pedido.cliente} · R$ ${pedido.total}`}
      empty={<EmptyState title="Sem pedidos" description="Os pedidos novos aparecem aqui." />}
    />
  );
}
```

### Linha expansível

Passe `renderExpanded` e cada item ganha um botão de chevron que abre um painel de
detalhe logo abaixo. Por padrão a expansão é **não controlada**; para controlar, passe
`expandedKeys` **e** `onExpandedChange` juntos — o tipo `DataListExpandProps` recusa um
sem o outro em tempo de compilação.

```tsx
import { useState } from 'react';
import { DataList, type DataListKey, formatCell, ThemedText } from 'tempest-react-native-sdk/ui';

type Pedido = { id: string; cliente: string; total: number; latenciaMs: number };

const PEDIDOS: Pedido[] = [
  { id: 'p1', cliente: 'Ada', total: 120.5, latenciaMs: 4321 },
  { id: 'p2', cliente: 'Grace', total: 89, latenciaMs: 980 },
];

export function PedidosExpansiveis() {
  const [abertos, setAbertos] = useState<DataListKey[]>([]);

  return (
    <DataList
      items={PEDIDOS}
      keyExtractor={(pedido) => pedido.id}
      expandedKeys={abertos}
      onExpandedChange={setAbertos}
      expandLabel={(pedido) => `Detalhes do pedido de ${pedido.cliente}`}
      renderItem={(pedido) => pedido.cliente}
      renderExpanded={(pedido) => (
        <ThemedText type="small">
          {`Latência: ${String(formatCell(pedido.latenciaMs, 'duration-ms', 'pt-BR'))}`}
        </ThemedText>
      )}
    />
  );
}
```

O tutorial mostra o mesmo padrão ligado a uma API real em
[Listas expansíveis e formatadores](../tutorial/data.md#listas-expansiveis-e-formatadores).

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `items` | `readonly T[]` | — | A coleção; um item de lista por entrada. |
| `renderItem` | `(item: T, index: number) => ReactNode` | — | Conteúdo de cada item. Texto vira `Text` temático. |
| `keyExtractor` | `(item: T, index: number) => DataListKey` | índice | Chave estável. Também identifica o item em `expandedKeys`. |
| `renderExpanded` | `(item: T, index: number) => ReactNode` | — | Painel de detalhe. Liga o botão de expandir. |
| `expandLabel` | `(item: T, index: number) => string` | `"Mostrar detalhes da linha N"` (chave `tempest.dataTable.expandRow`) | Nome acessível do botão de expandir. |
| `expandedKeys` | `readonly DataListKey[]` | — | Chaves abertas (modo controlado). Exige `onExpandedChange`. |
| `onExpandedChange` | `(keys: DataListKey[]) => void` | — | Recebe a próxima lista de chaves abertas. Exige `expandedKeys`. |
| `empty` | `ReactNode` | `null` | O que aparece no lugar da lista quando `items` está vazio. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |
| `itemStyle` | `StyleProp<ViewStyle>` | — | Estilo de cada item (não há seletor de CSS para alcançar o `<li>`). |

`DataList` também aceita os `ViewProps` do contêiner (`testID`, `accessibilityLabel`…).
`DataListKey` é `string | number`.

!!! tip "Sem `keyExtractor`, a chave é o índice"
    Funciona para uma lista que nunca muda, mas um item removido no meio faz o painel
    aberto "pular" para o vizinho. Com expansão, passe sempre `keyExtractor`.

!!! warning "Milhares de itens? Use `VirtualList`"
    `DataList` monta todos os itens. Para listas longas, troque por
    [`VirtualList`](#virtuallist), que só monta a janela visível.

!!! info "Diferença do web"
    `className` vira `style`, os atributos do `<ul>` viram `ViewProps` e `itemStyle` é
    novo. O rótulo padrão do botão de expandir vem do `I18nProvider` quando existe; sem
    ele, PT-BR (ou inglês quando o locale é `en`).

## `formatCell`

Formata um valor de campo para exibição com os mesmos formatos declarativos do `format`
de coluna do `DataTable` web. Strings numéricas (`"4321"`) são convertidas; valor
ausente ou não numérico vira `"—"`.

```tsx
import { View } from 'react-native';
import { formatCell, ThemedText } from 'tempest-react-native-sdk/ui';

export function FormatCellExemplos() {
  return (
    <View>
      <ThemedText>{formatCell(4321, 'duration-ms')}</ThemedText>
      <ThemedText>{formatCell(0.125, 'percent')}</ThemedText>
      <ThemedText>{formatCell(1_250_000, 'compact', 'en-US')}</ThemedText>
      <ThemedText>{formatCell('1234.5', 'number')}</ThemedText>
      <ThemedText>{formatCell(null, 'number')}</ThemedText>
      <ThemedText>{formatCell(true, (ativo: boolean) => (ativo ? 'Ativo' : 'Inativo'))}</ThemedText>
    </View>
  );
}
```

| Parâmetro | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `value` | `TValue` | — | O valor bruto do campo. |
| `format` | `DataListCellFormat<TValue>` | — | `'duration-ms'`, `'percent'`, `'compact'`, `'number'` ou uma função `(value) => ReactNode`. |
| `locale` | `string` | `'pt-BR'` | Locale BCP 47 da formatação numérica. |

Retorna `ReactNode`. `DataListNumericFormat` é a união dos quatro formatos nomeados.

!!! info "Diferença do web"
    A assinatura é `formatCell(value, format, locale)`. No web é
    `formatCell(format, value, row, locale)`, porque lá existe o conceito de coluna e
    linha da tabela; aqui não.

!!! tip "Interpolando numa string"
    O retorno é `ReactNode` para aceitar o formatador customizado. Dentro de template
    string, envolva com `String(...)`, como no exemplo da linha expansível.

## `VirtualList`

Lista virtual de **altura fixa** por cima do `FlatList`: só a janela visível (mais um
buffer) fica montada, então milhares de linhas continuam leves em Android, iOS e web.
Como toda linha tem `itemHeight`, o `FlatList` recebe `getItemLayout` e pula para
qualquer posição sem medir.

```tsx
import { VirtualList } from 'tempest-react-native-sdk/ui';

type Log = { id: string; mensagem: string };

const LOGS: Log[] = Array.from({ length: 5000 }, (_, index) => ({
  id: String(index),
  mensagem: `Evento #${index + 1}`,
}));

export function LogsScreen() {
  return (
    <VirtualList
      items={LOGS}
      itemHeight={44}
      height={400}
      label="Logs do servidor"
      getKey={(log) => log.id}
      renderItem={(log) => log.mensagem}
    />
  );
}
```

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `items` | `readonly T[]` | — | A coleção. |
| `itemHeight` | `number` | — | Altura de **toda** linha, em dp. |
| `renderItem` | `(item: T, index: number) => ReactNode` | — | Desenha uma linha. Texto vira `Text` temático. |
| `height` | `DimensionValue` | — | Altura da área rolável (`400`, `"50%"`, `"auto"`). |
| `overscan` | `number` | `4` | Linhas extras acima/abaixo da janela. Vira o `windowSize` do `FlatList`. |
| `getKey` | `(item: T, index: number) => string \| number` | índice | Chave estável por linha. |
| `label` | `string` | — | Nome acessível da lista. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do `FlatList`. Um `height` aqui é sobrescrito por `height`. |

!!! warning "Dentro de um `ScrollView`, use `height` numérico"
    A lista sempre liga `nestedScrollEnabled` (sem isso o Android entrega todo arraste
    vertical para o `ScrollView` de fora). Com `height` **numérico** a janela continua
    funcionando e o aviso de aninhamento do React Native some. Com `"50%"` ou `"auto"`
    dentro de outro scroll o aviso aparece de propósito: nesse caso faça da lista o
    scroll principal da tela.

!!! tip "Memorize o `renderItem`"
    Cada linha é memoizada. Um `renderItem` inline recria todas as linhas a cada
    render; com `useCallback`, só as linhas que entram na janela renderizam.

!!! info "Linhas de alturas diferentes"
    `VirtualList` pressupõe altura fixa. Para linhas de alturas variadas, use o
    `FlatList` do React Native diretamente.

## `ListTile` e `ListSection`

`ListTile` é a linha clássica de tela de ajustes: título, subtítulo, valor à direita e
slots para ícone ou controle. `ListSection` agrupa várias delas num cartão com título e
rodapé, no estilo das listas agrupadas do iOS e do Android.

```tsx
import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Icon, ListSection, ListTile, Switch } from 'tempest-react-native-sdk/ui';

export function AjustesScreen() {
  const [notificacoes, setNotificacoes] = useState(true);

  return (
    <View>
      <ListSection title="Conta" footer="Seu e-mail não é exibido para outros usuários.">
        <ListTile
          title="E-mail"
          value="ada@exemplo.com"
          leftSlot={<Icon name="user" size={20} />}
        />
        <ListTile
          title="Plano"
          subtitle="Renova em 12/01"
          value="Pro"
          showChevron
          onPress={() => router.push('/plano')}
        />
      </ListSection>
      <ListSection title="Preferências">
        <ListTile
          title="Notificações"
          rightSlot={<Switch accessibilityLabel="Notificações" checked={notificacoes} onChange={setNotificacoes} />}
        />
        <ListTile title="Exportar dados" subtitle="Disponível no plano Pro" disabled />
      </ListSection>
    </View>
  );
}
```

Props de `ListTile`:

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `title` | `string` | — | Texto principal. |
| `subtitle` | `string` | — | Linha secundária abaixo do título. |
| `value` | `string` | — | Valor à direita (ex.: o plano atual). |
| `leftSlot` | `ReactNode` | — | Ícone ou avatar à esquerda. |
| `rightSlot` | `ReactNode` | — | Controle à direita (ex.: `Switch`). |
| `showChevron` | `boolean` | `false` | Mostra `›` no fim, indicando navegação. |
| `trailingIcon` | `ReactNode` | — | Substitui o chevron por outro nó. |
| `onPress` | `PressableProps['onPress']` | — | Torna a linha um botão (`accessibilityRole="button"`). |
| `disabled` | `boolean` | `false` | Esmaece a linha e bloqueia o toque. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da linha. |
| `testID` | `string` | — | ID para testes. |

Props de `ListSection`: `title?: string`, `footer?: string`, `style?` e `children` (as
linhas).

!!! tip "Linha com `Switch` não precisa de `onPress`"
    Quando o controle fica em `rightSlot`, deixe a linha sem `onPress`: o toque é do
    `Switch`, e a linha não vira um segundo botão concorrente. Dê um
    `accessibilityLabel` ao controle, porque ele não herda o título da linha.

## `Accordion`

Seções que abrem e fecham, feitas com `Collapsible`. No modo padrão só uma fica aberta
por vez; com `multiple`, várias. Funciona controlado (`value` + `onChange`) ou não
controlado (`defaultValue`).

```tsx
import { useState } from 'react';
import { Accordion } from 'tempest-react-native-sdk/ui';

export function FaqScreen() {
  const [abertos, setAbertos] = useState<string[]>(['prazo']);

  return (
    <Accordion
      value={abertos}
      onChange={setAbertos}
      multiple
      items={[
        { id: 'prazo', title: 'Qual o prazo de entrega?', children: 'Até 5 dias úteis.' },
        { id: 'troca', title: 'Posso trocar o produto?', children: 'Sim, em até 30 dias.' },
        { id: 'pix', title: 'Aceitam Pix?', children: 'Em breve.', disabled: true },
      ]}
    />
  );
}
```

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `items` | `AccordionItem[]` | — | `{ id, title, children, disabled? }`. |
| `multiple` | `boolean` | `false` | Permite várias seções abertas. |
| `value` | `string[]` | — | Ids abertos (controlado). |
| `defaultValue` | `string[]` | `[]` | Ids abertos no início (não controlado). |
| `onChange` | `(openIds: string[]) => void` | — | Recebe a próxima lista de ids abertos. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |
| `testID` | `string` | — | Cada gatilho recebe `${testID}-${item.id}`. |

!!! info "Acessibilidade"
    Cada gatilho é um botão com `aria-expanded` e `aria-disabled`. Diferente do web, não
    há navegação por ↑↓/Home/End: no celular o leitor de tela já percorre os gatilhos
    em ordem.

## `DescriptionList`

Pares rótulo → valor de **um** registro (ficha de cliente, detalhes de pedido). O React
Native não tem `<dl>`, então cada par é um `listitem` e o rótulo carrega `role="term"`,
para o leitor de tela ler "rótulo, valor" na ordem.

```tsx
import { DescriptionList, ThemedText } from 'tempest-react-native-sdk/ui';

export function ClienteResumo() {
  return (
    <DescriptionList
      items={[
        { term: 'Nome', description: 'Ada Lovelace' },
        { term: 'CPF', description: '123.456.789-00' },
        { term: 'Status', description: <ThemedText themeColor="success">Ativo</ThemedText> },
      ]}
    />
  );
}
```

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `items` | `DescriptionListItem[]` | — | `{ term: ReactNode, description: ReactNode }`, uma linha cada. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

Aceita também os `ViewProps` do contêiner.

## `Timeline`

Linha do tempo vertical: feed de atividade, rastreio de pedido, log de auditoria. Cada
entrada tem um marcador (cor ou ícone), título, descrição opcional e uma coluna de meta
à direita.

```tsx
import { Icon, Timeline } from 'tempest-react-native-sdk/ui';

export function RastreioPedido() {
  return (
    <Timeline
      items={[
        { id: '1', title: 'Pedido criado', meta: '10:24' },
        { id: '2', title: 'Pagamento aprovado', meta: '10:25', marker: 'success' },
        {
          id: '3',
          title: 'Saiu para entrega',
          description: 'Previsão: hoje, até 18h',
          meta: '14:02',
          marker: 'warning',
          icon: <Icon name="truck" size={12} />,
        },
      ]}
    />
  );
}
```

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `items` | `TimelineItem[]` | — | Entradas, na ordem em que aparecem. |
| `connector` | `boolean` | `true` | Linha ligando os marcadores. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

`TimelineItem`: `id`, `title`, `description?`, `meta?`, `icon?` e `marker?`
(`TimelineMarker`: `'primary' | 'success' | 'warning' | 'danger' | 'neutral'`, default
`'primary'`).

!!! info "Acessibilidade"
    A lista é `role="list"` de `listitem`s; marcadores e conector ficam escondidos da
    tecnologia assistiva. Escreva o estado no `title` ou na `description` — a cor do
    marcador sozinha não é lida.

!!! info "Cor do ícone por tom"
    Cada marcador pinta um par medido: `primarySolid` / `primaryOnSolid`,
    `<status>Solid` / `<status>OnSolid` e, no `neutral`, `textSecondary` com ícone em
    `surface`. Um `icon` em texto (`"✓"`, `"!"`) herda essa cor e passa 3:1 (o mínimo de
    ícone) nos dois temas; antes era sempre branco e caía a 1,67:1 no `warning` escuro.

## `TreeView`

Árvore acessível para dados hierárquicos: categorias, permissões, pastas. Um nó com
`children` é um ramo (mesmo com array vazio); sem `children`, uma folha.

```tsx
import { useState } from 'react';
import { type TreeNode, TreeView } from 'tempest-react-native-sdk/ui';

const CATEGORIAS: TreeNode[] = [
  {
    id: 'vendas',
    label: 'Vendas',
    children: [
      { id: 'pedidos', label: 'Pedidos' },
      { id: 'devolucoes', label: 'Devoluções', disabled: true },
    ],
  },
  { id: 'estoque', label: 'Estoque', children: [] },
];

export function CategoriasScreen() {
  const [selecionado, setSelecionado] = useState<string | null>(null);

  return (
    <TreeView
      nodes={CATEGORIAS}
      label="Categorias"
      defaultExpandedIds={['vendas']}
      selectedId={selecionado}
      onSelect={(node) => setSelecionado(node.id)}
      strings={{ expand: 'Abrir', collapse: 'Fechar' }}
    />
  );
}
```

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `nodes` | `TreeNode[]` | — | Nós raiz. |
| `expandedIds` | `string[]` | — | Ramos abertos (controlado). |
| `defaultExpandedIds` | `string[]` | `[]` | Ramos abertos no início (não controlado). |
| `onExpandedChange` | `(expandedIds: string[]) => void` | — | Próxima lista de ramos abertos. |
| `selectedId` | `string \| null` | — | Nó selecionado (controlado). `null` = nenhum. |
| `defaultSelectedId` | `string \| null` | `null` | Seleção inicial (não controlado). |
| `onSelect` | `(node: TreeNode) => void` | — | Chamado ao selecionar um nó habilitado. |
| `toggleOnSelect` | `boolean` | `true` | Selecionar um ramo também abre/fecha. |
| `label` | `string` | — | Nome acessível da árvore. |
| `strings` | `Partial<TreeActionLabels>` | `tempest.treeView.expand` / `.collapse` ("Expandir" / "Recolher") | Nomes das ações de acessibilidade (só nativo); vencem o catálogo. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma dos rótulos embutidos. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

`TreeNode`: `id` (único na árvore toda), `label`, `children?`, `icon?`, `disabled?`.

!!! info "Diferença do web"
    No Android e no iOS, abrir e fechar um ramo são **ações de acessibilidade**
    (TalkBack/VoiceOver listam "Expandir"/"Recolher", ou o texto das chaves
    `tempest.treeView.*` do catálogo); `strings` e `locale` renomeiam essas ações e não
    existem no web. O chevron é um alvo de toque separado, que abre/fecha sem
    selecionar. `aria-level` só chega à tecnologia assistiva no react-native-web; no
    celular a profundidade é apenas visual. As setas do teclado funcionam no web e com
    teclado físico.

## `BarList`

Distribuição ranqueada — usuários por plano, erros por endpoint, vendas por categoria.
Rótulo, barra proporcional, valor e, se quiser, a fatia do total.

```tsx
import { BarList } from 'tempest-react-native-sdk/ui';

const PLANOS = [
  { label: 'Free', value: 128 },
  { label: 'Pro', value: 32 },
  { label: 'Team', value: 16 },
  { label: 'Enterprise', value: 4 },
  { label: 'Parceiro', value: 2 },
];

export function PlanosCard() {
  return (
    <BarList
      items={PLANOS}
      valueFormatter={(n) => `${n} ativos`}
      showPercentage
      max={3}
      otherLabel="Outros"
    />
  );
}
```

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `items` | `readonly BarListItem[]` | — | `{ label, value, color? }`. Valor não finito é descartado. |
| `valueFormatter` | `(value: number) => string` | o número como está | Como o valor aparece. |
| `showPercentage` | `boolean` | `false` | Mostra a fatia do total ao lado do valor. |
| `sort` | `'desc' \| 'asc' \| 'none'` | `'desc'` | Ordenação; `'none'` respeita a ordem recebida. |
| `max` | `number` | — | Mantém no máximo N linhas. |
| `otherLabel` | `string` | — | Agrega o que `max` cortou numa linha com esse rótulo. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

!!! info "Largura e percentual são números diferentes, de propósito"
    A largura da barra é relativa à **maior** linha, então a maior preenche a trilha. O
    percentual é a fatia do **total**. Valor negativo não desenha barra e mostra 0%, mas
    o número continua na lista; o total soma só os positivos.

!!! note "`otherLabel` só agrega quando sobra mais de uma linha"
    Se `max` cortar uma única linha, ela aparece com o próprio nome em vez de virar
    "Outros".

!!! tip "É lista, não figura"
    O contêiner tem papel de lista e cada linha é lida como uma frase ("Free, 128 ativos,
    62%") a partir do texto visível; a barra fica escondida do leitor de tela. As cores
    vêm de `useChartColors`, a mesma paleta dos gráficos; `color` por item tem
    prioridade.

### `buildBarListRows`

A aritmética do `BarList`, sem desenhar nada: ordena, corta e mede as linhas
(`percentage`, `width`, `index`). Serve para uma legenda, uma tabela ou um export com o
mesmo cálculo.

```tsx
import { View } from 'react-native';
import { buildBarListRows, ThemedText } from 'tempest-react-native-sdk/ui';

const PLANOS = [
  { label: 'Free', value: 128 },
  { label: 'Pro', value: 32 },
  { label: 'Team', value: 16 },
  { label: 'Enterprise', value: 4 },
  { label: 'Parceiro', value: 2 },
];

export function PlanosLegenda() {
  const rows = buildBarListRows({ items: PLANOS, max: 3, otherLabel: 'Outros' });

  return (
    <View>
      {rows.map((row) => (
        <ThemedText key={row.label}>{`${row.label}: ${row.percentage.toFixed(0)}%`}</ThemedText>
      ))}
    </View>
  );
}
```

Recebe `BuildBarListRowsOptions` (`items`, `sort?` = `'desc'`, `max?`, `otherLabel?`) e
devolve `BarListRow[]` (cada `BarListItem` mais `percentage`, `width` e `index`).

## `Sparkline`

Mini gráfico inline: só a forma, sem eixo nem legenda, desenhado com
`react-native-svg`. Coloque ao lado do número que ele explica.

```tsx
import { View } from 'react-native';
import { Sparkline, ThemedText } from 'tempest-react-native-sdk/ui';

export function ReceitaKpi() {
  const ultimos7 = [12, 18, 15, 22, 19, 27, 31];

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <ThemedText type="subtitle">R$ 31 mil</ThemedText>
      <Sparkline
        data={ultimos7}
        variant="area"
        width={120}
        height={32}
        valueFormatter={(v) => `R$ ${v} mil`}
      />
      <Sparkline data={ultimos7} variant="bar" min={0} max={40} locale="en" />
    </View>
  );
}
```

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `data` | `readonly number[]` | — | A série, em ordem. Valores não finitos são pulados. |
| `width` | `number` | `88` | Largura do desenho, em px. |
| `height` | `number` | `24` | Altura do desenho, em px. |
| `variant` | `'line' \| 'area' \| 'bar'` | `'line'` | Marca desenhada. |
| `color` | `string` | 1ª cor de série dos gráficos | Cor da marca. |
| `showEnd` | `boolean` | `true` em `line`/`area` | Ponto no último valor. |
| `min` / `max` | `number` | extremos da série | Fixa o eixo, para comparar várias sparklines. |
| `valueFormatter` | `(value: number) => string` | — | Formata os valores da descrição acessível. |
| `label` | `string` | frase gerada | Nome acessível; substitui a descrição automática. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Língua da descrição automática (`tempest.sparkline.*`). Veja [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

!!! warning "Para comparar linhas, fixe `min` e `max`"
    Cada sparkline se escala pela própria série. Duas linhas lado a lado com escalas
    diferentes contam uma história falsa; passe o mesmo `min`/`max` para todas.

!!! info "Acessibilidade"
    A sparkline é uma imagem (`accessibilityRole="image"`) com uma frase descrevendo
    direção, pontas e extremos. Sem eixo nem legenda, essa é a única leitura possível
    fora da visão. A frase segue o `I18nProvider` (chaves `tempest.sparkline.*`).

## `Masonry`

Cards de alturas desiguais empacotados em colunas com a base alinhada. Cada card informa
a altura por `onLayout` e vai para a coluna mais curta. O número de colunas segue a
**largura do contêiner**, não a da janela — uma galeria dentro de uma folha continua
estreita.

```tsx
import { View } from 'react-native';
import { Image, Masonry, ThemedText } from 'tempest-react-native-sdk/ui';

type Foto = { id: string; url: string; legenda: string };

export function GaleriaScreen({ fotos }: { fotos: Foto[] }) {
  return (
    <Masonry items={fotos} itemKey={(foto) => foto.id} columns={{ 0: 2, 700: 3 }} gap={8}>
      {(foto) => (
        <View>
          <Image src={foto.url} alt={foto.legenda} style={{ width: '100%', aspectRatio: 1 }} />
          <ThemedText type="caption">{foto.legenda}</ThemedText>
        </View>
      )}
    </Masonry>
  );
}
```

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `items` | `readonly T[]` | — | O que distribuir. |
| `children` | `(item: T, index: number) => ReactNode` | — | Desenha um card. |
| `itemKey` | `(item: T, index: number) => string \| number` | índice | Chave estável por card. |
| `columns` | `number \| Record<number, number>` | `{ 0: 1, 640: 2, 1024: 3 }` | Número fixo ou mapa "a partir desta largura, N colunas". |
| `gap` | `number` | `theme.spacing.lg` | Espaço entre cards, em dp. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

!!! tip "O primeiro frame não fica em branco"
    Antes de medir, os cards são distribuídos em ordem com peso igual; quando as alturas
    chegam, a distribuição é refeita. Só uma altura que mudou dispara novo render.

!!! warning "Não é virtualizado"
    Todos os cards ficam montados. Para centenas de fotos, prefira um `FlatList` com
    `numColumns`.

## `Markdown`

Renderiza Markdown a partir de uma árvore de nós — nunca de uma string HTML — com o
mesmo parser do SDK web. Suporta títulos ATX, parágrafos, ênfase (`**`, `*`/`_`, `~~`),
código inline, links, imagens, quebras, blocos de código, citações, listas (aninhadas),
tabelas GFM e linhas horizontais.

```tsx
import { type Href, router } from 'expo-router';
import { Linking } from 'react-native';
import { Markdown } from 'tempest-react-native-sdk/ui';

const NOTAS = `## Novidades da versão 2.0

- **Modo escuro** em todas as telas
- Exportação em \`CSV\`

Veja o [changelog completo](https://exemplo.com/changelog).

\`\`\`ts
const total = itens.reduce((soma, item) => soma + item.preco, 0);
\`\`\`
`;

export function NovidadesScreen() {
  return (
    <Markdown
      source={NOTAS}
      locale="pt-BR"
      onLinkPress={(href) => {
        if (href.startsWith('/')) router.push(href as Href);
        else Linking.openURL(href).catch(() => undefined);
      }}
    />
  );
}
```

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `source` | `string` | — | O texto Markdown. |
| `headingOffset` | `number` | `2` | Nível de título para o qual `#` é mapeado. No nativo só escolhe o tamanho. |
| `highlightCode` | `boolean` | `true` | Renderiza blocos de código com `CodeBlock` (cópia, numeração). |
| `showLineNumbers` | `boolean` | `false` | Numera as linhas dos blocos de código. |
| `linkProps` | `Omit<TextProps, 'children' \| 'onPress'>` | — | Props extras de cada `Text` de link. |
| `onLinkPress` | `(href: string) => void` | `Linking.openURL` | Recebe a URL já validada quando o link é tocado. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Língua das palavras que o renderizador adiciona (`tempest.markdown.table` e as chaves do `CodeBlock`/`CopyButton`, que recebem a prop crua). Veja [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

Os tipos `MarkdownBlock`, `MarkdownInline` e `MarkdownAlign` descrevem a árvore
interpretada. O mesmo parser sai de `/ui`: `parseMarkdown(source)` devolve os
`MarkdownBlock[]` do documento e `parseInline(text)` os `MarkdownInline[]` de uma linha,
para extrair um sumário dos títulos ou renderizar a árvore do seu jeito:

```tsx
import { parseMarkdown } from 'tempest-react-native-sdk/ui';

export function headingsOf(source: string): string[] {
  return parseMarkdown(source).flatMap((block) =>
    block.type === 'heading'
      ? [block.children.map((node) => (node.type === 'text' ? node.value : '')).join('')]
      : []
  );
}
```

!!! warning "Links passam por uma allowlist de esquemas"
    Só `http`, `https`, `mailto`, `tel`, `sms` e URLs relativas viram link; imagens
    aceitam também `data:image` raster. `[clique](javascript:alert(1))` aparece como
    texto puro, e HTML cru é exibido como caracteres, nunca interpretado. É seguro
    renderizar conteúdo de usuário.

!!! info "Diferença do web"
    `linkProps` são props de `Text` (não há `target`/`rel`); o link abre por
    `onLinkPress`, que por padrão chama `Linking.openURL`. Imagens num parágrafo viram
    blocos de largura total (16:9, `contain`), porque o tamanho é desconhecido até
    carregar.

## `CodeBlock`

Trecho de código somente leitura: cores de sintaxe, numeração opcional e botão de
copiar. Linhas longas rolam para o lado (a menos que `wrap`) e o texto é selecionável.

```tsx
import { CodeBlock } from 'tempest-react-native-sdk/ui';

const SNIPPET = `import { Button } from 'tempest-react-native-sdk/ui';

export function Salvar() {
  return <Button title="Salvar" />;
}`;

export function CodigoExemplo() {
  return (
    <CodeBlock
      code={SNIPPET}
      language="tsx"
      filename="src/components/Salvar.tsx"
      showLineNumbers
      highlightLines={[4]}
      maxHeight={280}
      locale="pt-BR"
    />
  );
}
```

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `code` | `string` | — | O código. Linhas em branco no início e no fim são removidas. |
| `language` | `string` | — | Gramática ou apelido (`ts`, `bash`, `json`…). Desconhecida = texto puro. |
| `filename` | `ReactNode` | — | Mostrado no cabeçalho, normalmente um caminho. |
| `showLineNumbers` | `boolean` | `false` | Numera as linhas. |
| `highlightLines` | `readonly number[]` | — | Linhas (a partir de 1) destacadas. |
| `copyable` | `boolean` | `true` | Mostra o botão de copiar. |
| `maxHeight` | `number` ou porcentagem (`"50%"`) | — | Limita a altura; o corpo rola além dela. |
| `wrap` | `boolean` | `false` | Quebra linhas longas em vez de rolar para o lado. |
| `label` | `string` | nome da linguagem ou do arquivo | Nome acessível da região. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Língua do botão de copiar (`tempest.copyButton.*`) e do nome da região (`tempest.codeBlock.*`) — os dois seguem o mesmo valor. Veja [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

As linguagens conhecidas (`CodeLanguage`) são `typescript`, `javascript`, `tsx`, `jsx`,
`json`, `css`, `html`, `bash`, `python` e `sql`, com apelidos como `ts`, `js`, `sh`,
`shell`, `py`, `xml` e `scss`. `Token` e `TokenKind` descrevem a saída do tokenizador.

!!! info "Um `locale` para o bloco inteiro"
    O `CodeBlock` repassa a sua prop `locale` crua ao `CopyButton`, então o nome da região
    e o botão de copiar nunca misturam línguas. Sem a prop, os dois seguem o
    `I18nProvider` e leem as chaves do catálogo (`tempest.codeBlock.*`,
    `tempest.copyButton.*`); sem provider, pt-BR.

!!! tip "Cópia usa `expo-clipboard`"
    O botão é um `CopyButton`, que já faz parte das peers obrigatórias do SDK.

## `Kanban`

Quadro de colunas com cards, reordenáveis dentro da coluna e movíveis entre colunas por
**arraste com toque longo** ou pelas **ações de acessibilidade** que cada card oferece
(mover para cima/baixo, para a coluna anterior/próxima). O quadro não muda nada sozinho:
`onMove` relata a intenção uma vez e você aplica, normalmente com `applyKanbanMove`.

```tsx
import { useState } from 'react';
import { applyKanbanMove, Kanban, type KanbanColumn } from 'tempest-react-native-sdk/ui';

const COLUNAS_INICIAIS: KanbanColumn[] = [
  {
    id: 'todo',
    title: 'A fazer',
    cards: [
      { id: 'c1', content: 'Escrever testes' },
      { id: 'c2', content: 'Revisar PR' },
    ],
  },
  { id: 'doing', title: 'Fazendo', cards: [] },
  { id: 'done', title: 'Feito', cards: [], locked: true },
];

export function QuadroScreen() {
  const [colunas, setColunas] = useState(COLUNAS_INICIAIS);

  return (
    <Kanban
      columns={colunas}
      onMove={(move) => setColunas((atual) => applyKanbanMove(atual, move))}
      label="Sprint 42"
      emptyLabel="Arraste um card para cá"
    />
  );
}
```

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `columns` | `KanbanColumn[]` | — | `{ id, title, cards, locked? }`. Coluna `locked` recusa entradas, mas seus cards podem sair. |
| `onMove` | `(move: KanbanMove) => void` | — | Chamado uma vez por movimento confirmado. |
| `renderCard` | `(card: KanbanCard, column: KanbanColumn) => ReactNode` | `card.content` | Desenha um card. |
| `emptyLabel` | `ReactNode` | `tempest.kanban.empty` ("Nenhum card") | Texto de coluna vazia. |
| `cardRoleDescription` | `string` | `tempest.kanban.card` | Lido como dica (hint) de cada card. |
| `label` | `string` | `tempest.kanban.label` ("Quadro") | Nome acessível do quadro. |
| `disabled` | `boolean` | `false` | Bloqueia qualquer movimento. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma dos rótulos embutidos (inclusive as ações `tempest.kanban.move*`). |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do `ScrollView` horizontal. |

`KanbanCard` é `{ id, content }` e `KanbanMove` é
`{ cardId, fromColumn, toColumn, toIndex }`.

### `applyKanbanMove`

`applyKanbanMove(columns, move)` devolve **novos** arrays com o card no lugar. O
`toIndex` é lido do quadro antes do movimento e o card é removido antes de inserir, o
que acerta o destino nas duas direções. Se o card ou a coluna de origem não existirem,
devolve `columns` sem mudança.

!!! warning "O arraste precisa do `GestureHandlerRootView`"
    O toque longo usa `react-native-gesture-handler`. O `TempestProvider` já envolve o
    app num `GestureHandlerRootView`; se você montar o quadro fora dele (num teste ou
    num app sem o provider), envolva a raiz você mesmo. As ações de acessibilidade
    funcionam mesmo sem o arraste.

!!! info "Diferença do web"
    `cardRoleDescription` vira a dica de acessibilidade de cada card (o React Native não
    tem role description); `locale` é adição nativa (veja
    [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma)).
    Diferente do caminho de teclado do web, as ações conseguem levar um card para uma
    coluna vazia.

## `Transfer`

Dois painéis e controles de mover: escolher um subconjunto de um catálogo (papéis de um
usuário, colunas de um relatório). É controlado só pelos ids do lado de destino; os
painéis são derivados de `items` a cada render.

```tsx
import { useState } from 'react';
import { Transfer, type TransferItem } from 'tempest-react-native-sdk/ui';

const PAPEIS: TransferItem[] = [
  { id: 'admin', label: 'Administrador' },
  { id: 'editor', label: 'Editor' },
  { id: 'leitor', label: 'Leitor', disabled: true },
  { id: 'financeiro', label: 'Financeiro', searchText: 'financeiro faturas' },
];

export function PapeisScreen() {
  const [selecionados, setSelecionados] = useState<string[]>(['leitor']);

  return (
    <Transfer
      items={PAPEIS}
      value={selecionados}
      onChange={setSelecionados}
      sourceTitle="Papéis disponíveis"
      targetTitle="Papéis do usuário"
      height={200}
    />
  );
}
```

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `items` | `readonly TransferItem[]` | — | Catálogo completo. |
| `value` | `readonly string[]` | — | Ids do lado de destino (controlado). |
| `onChange` | `(value: string[]) => void` | — | Próximo valor, sempre na ordem do catálogo. |
| `sourceTitle` | `ReactNode` | `tempest.transfer.sourceTitle` (`"Disponíveis"`) | Título do painel de origem. |
| `targetTitle` | `ReactNode` | `tempest.transfer.targetTitle` (`"Selecionados"`) | Título do painel de destino. |
| `searchable` | `boolean` | `true` acima de 8 itens | Caixa de busca em cada painel. |
| `renderItem` | `(item: TransferItem, side: TransferSide) => ReactNode` | `item.label` | Corpo da linha. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Língua dos rótulos (`tempest.transfer.*`). Veja [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |
| `height` | `number` | `256` | Altura da área rolável de cada painel, em dp. |
| `disabled` | `boolean` | `false` | Bloqueia qualquer movimento. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

`TransferItem`: `id`, `label`, `searchText?` (o que a busca compara; cai para `label`
quando é string), `disabled?` (linha que não se move) e `data?` (o que você quiser de
volta em `renderItem`). `TransferSide` é `'source' | 'target'`.

!!! info "Diferença do web"
    Os painéis ficam **empilhados** (origem em cima, destino embaixo), porque duas listas
    lado a lado não cabem num celular; por isso as setas apontam para baixo e para
    cima. Um toque longo move uma linha (o duplo clique do web). Os movimentos são
    anunciados numa live region no Android e no web e por `announceForAccessibility` no
    iOS.

## `Scheduler`

Agenda: eventos posicionados numa grade de horários ao longo de dias consecutivos.
Eventos sobrepostos dividem colunas, e um evento que cruza a meia-noite aparece nos dois
dias. Os horários são lidos na hora local do aparelho.

```tsx
import { type Href, router } from 'expo-router';
import { Scheduler, type SchedulerEvent } from 'tempest-react-native-sdk/ui';

const hoje = new Date();
const em = (hora: number, minuto = 0) =>
  new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), hora, minuto);

const RESERVAS: SchedulerEvent[] = [
  { id: 'r1', title: 'Corte', start: em(9), end: em(10) },
  { id: 'r2', title: 'Barba', start: em(9, 30), end: em(10, 15) },
  { id: 'r3', title: 'Feriado local', start: em(0), end: em(23, 59), allDay: true },
];

export function AgendaScreen() {
  return (
    <Scheduler
      events={RESERVAS}
      days={3}
      startHour={7}
      endHour={21}
      onEventClick={(evento) => router.push(`/reservas/${evento.id}` as Href)}
      onSlotClick={(inicio) => console.log('Nova reserva em', inicio)}
    />
  );
}
```

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `events` | `readonly SchedulerEvent[]` | — | `{ id, title, start, end, allDay?, data? }`. |
| `anchor` | `Date` | hoje | Qualquer dia dentro do intervalo exibido. |
| `days` | `number` | `7` | Dias consecutivos. `1` = dia, `7` = semana. |
| `startHour` | `number` | `8` | Primeira hora visível (`0`–`23`). |
| `endHour` | `number` | `20` | Última hora visível (`1`–`24`). |
| `snapMinutes` | `number` | `30` | Arredondamento do toque num espaço vazio. |
| `onEventClick` | `(event: SchedulerEvent) => void` | — | Toque num evento. |
| `onSlotClick` | `(start: Date) => void` | — | Toque num espaço vazio, já arredondado. |
| `renderEvent` | `(event: SchedulerEvent) => ReactNode` | horário + título | Conteúdo do evento. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Locale dos rótulos de dia e hora e de `tempest.scheduler.grid` / `.allDay` ("Dia inteiro"). Veja [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |
| `showCurrentTime` | `boolean` | `true` | Linha da hora atual. |
| `now` | `Date` | relógio real, a cada minuto | "Agora" fixo para o indicador (útil em testes). |
| `hourHeight` | `number` | `48` | Altura de uma hora, em px. |
| `maxHeight` | `number` | `512` | Altura máxima da grade rolável. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

!!! tip "No celular, mostre menos dias"
    Uma semana inteira deixa cada coluna estreita demais. `days={1}` ou `days={3}` lê
    melhor numa tela de telefone.

!!! info "Diferença do web"
    "Click" é um toque (os nomes `onEventClick`/`onSlotClick` foram mantidos por
    paridade). `hourHeight` e `maxHeight` são adições do nativo. Os tipos `DayWindow` e
    `PlacedEvent` também são exportados e descrevem o layout interno.

## `Carousel`

Slider horizontal que mostra um slide por vez, com setas (desabilitadas nas pontas,
a menos que `loop`) e pontos indicadores. No Android e no iOS a trilha é um
`ScrollView` paginado, então deslizar também troca o slide.

```tsx
import { useState } from 'react';
import { Carousel, Image } from 'tempest-react-native-sdk/ui';

export function DestaquesCarousel() {
  const [atual, setAtual] = useState(0);

  return (
    <Carousel index={atual} onIndexChange={setAtual} loop>
      <Image src="https://exemplo.com/banner-1.jpg" alt="Promoção de verão" style={{ height: 180 }} />
      <Image src="https://exemplo.com/banner-2.jpg" alt="Frete grátis" style={{ height: 180 }} />
      <Image src="https://exemplo.com/banner-3.jpg" alt="Novidades" style={{ height: 180 }} />
    </Carousel>
  );
}
```

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `children` | `ReactNode[]` | — | Os slides, um visível por vez. |
| `loop` | `boolean` | `false` | Volta ao início/fim em vez de parar. |
| `showArrows` | `boolean` | `true` | Botões de anterior/próximo. |
| `showDots` | `boolean` | `true` | Pontos indicadores. |
| `index` | `number` | — | Slide ativo (controlado). |
| `defaultIndex` | `number` | `0` | Slide inicial (não controlado). |
| `onIndexChange` | `(index: number) => void` | — | Chamado a cada troca de slide. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Língua dos rótulos `tempest.carousel.*` (inglês para `en`/`en-*`); pula o catálogo. Só no nativo. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

!!! info "Diferença do web"
    As setas ← → do teclado só funcionam no web, a única plataforma em que a região
    recebe foco. No celular, TalkBack e VoiceOver chegam às setas e aos pontos
    separadamente.

## Filtros

Quatro peças fecham o ciclo de filtrar uma coleção:

- `FilterBar` — chips removíveis dos filtros aplicados e um editor para adicionar outro.
- `applyFilters` — roda um `Filter[]` sobre uma lista em memória.
- `filtersToSearchParams` / `filtersFromSearchParams` — levam os filtros para a URL e de
  volta (deep link).
- `filtersToQueryParams` — codifica os filtros para um backend paginado.

E um quinto, independente: `FilterPanel`, a moldura de um formulário de filtros fixo.

### `FilterBar` + `applyFilters`

Declare os campos filtráveis, guarde o `Filter[]` no estado e aplique sobre a lista. Os
filtros combinam com **E** (AND).

```tsx
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import {
  applyFilters,
  DataList,
  type Filter,
  FilterBar,
  type FilterField,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

const CAMPOS: FilterField[] = [
  {
    name: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'paid', label: 'Pago' },
      { value: 'late', label: 'Atrasado' },
    ],
  },
  { name: 'total', label: 'Total', type: 'number' },
  { name: 'cliente', label: 'Cliente', type: 'text' },
  { name: 'criadoEm', label: 'Criado em', type: 'date' },
];

const ORDENS = [
  { id: '1', cliente: 'Ada', status: 'paid', total: 120, criadoEm: '2026-03-05' },
  { id: '2', cliente: 'Alan', status: 'late', total: 310, criadoEm: '2026-03-07' },
];

export function OrdensScreen() {
  const [filtros, setFiltros] = useState<Filter[]>([]);
  const visiveis = useMemo(() => applyFilters(ORDENS, filtros), [filtros]);

  return (
    <View style={{ gap: 12 }}>
      <FilterBar
        fields={CAMPOS}
        value={filtros}
        onChange={setFiltros}
        actions={<ThemedText type="caption">{`${visiveis.length} de ${ORDENS.length}`}</ThemedText>}
      />
      <DataList
        items={visiveis}
        keyExtractor={(ordem) => ordem.id}
        renderItem={(ordem) => `${ordem.cliente} · ${ordem.status} · R$ ${ordem.total}`}
        empty="Nenhum pedido corresponde aos filtros."
      />
    </View>
  );
}
```

Props de `FilterBar`:

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `fields` | `readonly FilterField[]` | — | Campos que a pessoa pode filtrar. |
| `value` | `readonly Filter[]` | — | Filtros aplicados (controlado). |
| `onChange` | `(filters: Filter[]) => void` | — | Próximo conjunto de filtros. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Língua dos rótulos (`tempest.filterBar.*`, operadores em `tempest.filterBar.operators.*`). Veja [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |
| `actions` | `ReactNode` | — | Renderizado no fim da barra (contador, "salvar visão"). |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

Os tipos do modelo:

| Tipo | Forma |
| --- | --- |
| `FilterField` | `{ name, label, type, options?, operators?, placeholder? }` |
| `FilterFieldType` | `'text' \| 'number' \| 'date' \| 'select' \| 'boolean'` |
| `Filter` | `{ field, operator, value? }` — `value` é string, ou lista para `between` (par) e `in` |
| `FilterOperator` | `'eq' \| 'ne' \| 'contains' \| 'gt' \| 'gte' \| 'lt' \| 'lte' \| 'between' \| 'in' \| 'empty' \| 'notEmpty'` |

Operadores oferecidos por tipo (o primeiro é o padrão):

| Tipo | Operadores |
| --- | --- |
| `text` | `contains`, `eq`, `ne`, `empty`, `notEmpty` |
| `number` | `eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `between` |
| `date` | `eq`, `gt`, `gte`, `lt`, `lte`, `between` |
| `select` | `eq`, `ne`, `in`, `empty`, `notEmpty` |
| `boolean` | `eq` |

!!! info "Como `applyFilters` compara"
    A comparação segue o tipo do valor **da linha**: número compara como número, data
    compara por **dia** (`2026-03-05T13:00:00Z` é `>= 2026-03-05`) e o resto como texto
    com ordenação numérica (`"item 2"` antes de `"item 10"`). `eq` diferencia
    maiúsculas; `contains` não. `empty` casa com ausente, texto em branco e lista vazia
    — nunca com `0` ou `false`. Filtro incompleto é ignorado, não esvazia a lista.

!!! info "Diferença do web"
    Os `<select>` do web viram pílulas de opção (cada escolha a um toque), valores
    numéricos abrem o teclado numérico e datas são digitadas como `AAAA-MM-DD`. O
    contador de filtros ativos é uma live region educada.

### Filtros na URL (deep link)

`filtersToSearchParams(filters)` serializa um parâmetro por filtro
(`campo=operador:valor`, com `|` entre os valores de `between`/`in`), e
`filtersFromSearchParams(params, fields)` lê de volta, descartando o que não parseia ou
cita campo desconhecido.

Os dois falam a língua do Expo Router: `filtersFromSearchParams` aceita direto o objeto
de `useLocalSearchParams()` (um parâmetro repetido chega como array), e
`filtersToSearchParams(filters, { format: 'object' })` devolve um objeto pronto para
`router.setParams`, com o campo repetido como array.

```tsx
import { router, useLocalSearchParams } from 'expo-router';
import {
  type Filter,
  FilterBar,
  type FilterField,
  filtersFromSearchParams,
  filtersToSearchParams,
} from 'tempest-react-native-sdk/ui';

const CAMPOS: FilterField[] = [
  { name: 'total', label: 'Total', type: 'number' },
  { name: 'cliente', label: 'Cliente', type: 'text' },
];

const SEM_FILTROS = Object.fromEntries(CAMPOS.map((campo) => [campo.name, undefined]));

export function OrdensComLink() {
  const filtros = filtersFromSearchParams(useLocalSearchParams(), CAMPOS);

  const aplicar = (proximos: Filter[]): void => {
    router.setParams({ ...SEM_FILTROS, ...filtersToSearchParams(proximos, { format: 'object' }) });
  };

  return <FilterBar fields={CAMPOS} value={filtros} onChange={aplicar} />;
}
```

!!! warning "`router.setParams` mescla, não substitui"
    `setParams` junta o objeto novo aos parâmetros atuais. Sem o `SEM_FILTROS` (cada
    campo em `undefined`), o filtro que o usuário removeu continuaria na rota.

| Chamada | Devolve |
| --- | --- |
| `filtersToSearchParams(filters)` | `URLSearchParams` — para montar uma URL (`?${params.toString()}`), um link compartilhado ou o `fetch`. |
| `filtersToSearchParams(filters, { format: 'object' })` | `Record<string, string \| string[]>` — para `router.setParams` ou o `params` de um `Href`. |
| `filtersFromSearchParams(params, fields)` | `Filter[]` — `params` é `URLSearchParams` ou `FilterRouteParams`. |

`FilterRouteParams` (`Record<string, string | string[] | undefined>`) é o formato de
`useLocalSearchParams()`; `FiltersToSearchParamsOptions` tipa o segundo argumento
(`format?: 'searchParams' | 'object'`, default `'searchParams'`). Os dois são exportados
de `tempest-react-native-sdk/ui`.

### `filtersToQueryParams` — filtrar no servidor

Quando a lista é paginada no servidor, a página em memória não é o resultado inteiro e
`applyFilters` não serve. `filtersToQueryParams` codifica o mesmo `Filter[]` na
convenção `<coluna>__<op>` que o `tempest-fastapi-sdk` lê.

```tsx
import { type Filter, filtersToQueryParams } from 'tempest-react-native-sdk/ui';

export async function buscarOrdens(filtros: Filter[], pagina: number): Promise<unknown> {
  const params = filtersToQueryParams(filtros);
  params.set('page', String(pagina));
  const resposta = await fetch(`https://api.exemplo.com/orders?${params.toString()}`);
  return resposta.json();
}

export const paramsDjango = filtersToQueryParams(
  [{ field: 'razao_social', operator: 'eq', value: 'ACME' }],
  { substringColumns: ['razao_social'], operatorSuffix: { ne: '__exclude' } },
);
```

| Operador | Parâmetro |
| --- | --- |
| `eq` | `campo` (ou `campo__iexact` para as colunas de `substringColumns`, default `["name"]`) |
| `ne` | `campo__ne` |
| `contains` | `campo__icontains` |
| `gt` `gte` `lt` `lte` | `campo__gt` … `campo__lte` |
| `between` | `campo__between` duas vezes, menor primeiro |
| `in` | `campo__in` uma vez por valor |
| `empty` / `notEmpty` | `campo__isnull=true` / `=false` |

`FiltersToQueryParamsOptions` aceita `substringColumns` (colunas cujo `eq` vira
`__iexact`) e `operatorSuffix` (sufixos que diferem do dialeto padrão).

!!! warning "O backend precisa declarar cada chave"
    Um `status__ne` que o schema de paginação não declara é descartado pelo FastAPI sem
    erro, e o filtro simplesmente não acontece. E `isnull` só casa `NULL`: uma coluna
    que guarda `""` não responde a `empty` no servidor, enquanto `applyFilters` trata
    texto em branco como vazio.

### `describeFilter` e `operatorsFor`

`describeFilter(filter, fields, locale?, words?)` devolve o filtro em palavras — a mesma
frase do chip e do anúncio do leitor de tela. `operatorsFor(field)` lista os operadores
que um campo oferece (os de `field.operators`, ou os padrões do tipo).

```tsx
import { describeFilter, type FilterField, operatorsFor } from 'tempest-react-native-sdk/ui';

const CAMPOS: FilterField[] = [
  {
    name: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'paid', label: 'Pago' },
      { value: 'late', label: 'Atrasado' },
    ],
  },
  { name: 'total', label: 'Total', type: 'number' },
];

export const frase = describeFilter(
  { field: 'status', operator: 'in', value: ['paid', 'late'] },
  CAMPOS,
);
export const operadoresTotal = operatorsFor(CAMPOS[1]);
```

`frase` vale `"Status é um de Pago, Atrasado"`. Para outra língua além de PT-BR e
inglês, passe `words: FilterWords` (`{ operators, and }`).

### `FilterPanel`

A moldura de um conjunto **fixo** de filtros: um cartão com título, uma grade com os
campos que a tela declara e as ações que não pertencem a nenhum campo (limpar, aplicar,
exportar). Não guarda estado: combine com `useDraftFilters` de
`tempest-react-native-sdk/hooks`, que separa o rascunho do valor aplicado.

```tsx
import { View } from 'react-native';
import { useDraftFilters } from 'tempest-react-native-sdk/hooks';
import { applyFilters, type Filter, FilterPanel, Input, ThemedText } from 'tempest-react-native-sdk/ui';

const ORDENS = [
  { id: '1', cliente: 'Ada', status: 'paid', total: 120 },
  { id: '2', cliente: 'Alan', status: 'late', total: 310 },
];

export function RelatorioFiltros() {
  const filtros = useDraftFilters({ cliente: '', minimo: '' });
  const ativos: Filter[] = [
    { field: 'cliente', operator: 'contains', value: filtros.applied.cliente },
    { field: 'total', operator: 'gte', value: filtros.applied.minimo },
  ];
  const visiveis = applyFilters(ORDENS, ativos);

  return (
    <View style={{ gap: 12 }}>
      <FilterPanel
        onApply={() => filtros.apply()}
        onClear={filtros.clear}
        applyDisabled={!filtros.isDirty}
        minFieldWidth={160}>
        <Input
          label="Cliente"
          value={filtros.draft.cliente}
          onChangeText={(cliente) => filtros.set({ cliente })}
          onSubmitEditing={() => filtros.apply()}
        />
        <Input
          label="Total mínimo"
          keyboardType="numeric"
          value={filtros.draft.minimo}
          onChangeText={(minimo) => filtros.set({ minimo })}
          onSubmitEditing={() => filtros.apply()}
        />
      </FilterPanel>
      <ThemedText type="caption">{`${visiveis.length} pedidos`}</ThemedText>
    </View>
  );
}
```

Repare que um filtro com valor vazio (`cliente: ''`) é incompleto e o `applyFilters` o
ignora — o campo em branco não esvazia a lista.

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | Os controles de filtro, uma célula da grade cada. |
| `title` | `ReactNode` | `tempest.filterPanel.title` (`"Filtros"`) | Título. String vira título; nó é renderizado como está. |
| `actions` | `ReactNode` | — | Ações do cabeçalho que não são campos ("Exportar CSV"). |
| `onClear` | `() => void` | — | Volta aos filtros iniciais. O botão só aparece quando definido. |
| `onApply` | `() => void` | — | Publica o rascunho. O botão só aparece quando definido. |
| `applyDisabled` | `boolean` | `false` | Desabilita o aplicar — passe `!isDirty`. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Língua do título e dos botões padrão (`tempest.filterPanel.*`). Veja [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |
| `labels` | `Partial<FilterPanelLabels>` | — | Sobrescreve `title`, `clear` ou `apply`; vence o catálogo. |
| `minFieldWidth` | `number` | `192` | Largura mínima de um campo antes de a grade perder uma coluna, em dp. |
| `columns` | `number` | — | Número fixo de colunas. Substitui `minFieldWidth`. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do cartão. |

!!! warning "Enter não aplica sozinho"
    No nativo não existe `<form>`, então "Enter" num campo não envia nada. Ligue o
    `onSubmitEditing` de cada `Input` ao mesmo `apply`, como no exemplo.

!!! info "Diferença do web"
    O número de colunas segue a largura **do painel** (medida por `onLayout`), não a da
    janela, então o mesmo painel serve num telefone, num tablet e numa folha lateral.
    `columns` é um número fixo, não um `ResponsiveValue`. No web o cartão é um landmark
    `role="search"`; no Android e no iOS `search` significaria "campo de busca", então
    ali o cartão só leva o rótulo.

## Recapitulando

- `DataList` substitui `Table`/`DataTable` no celular: cada linha é um item, com
  `renderExpanded` para o detalhe e `formatCell` para formatar números.
- `VirtualList` é para milhares de linhas de altura fixa; dê um `height` numérico
  quando ela estiver dentro de outro scroll.
- `ListTile` + `ListSection` montam telas de ajustes; `Accordion`, `DescriptionList`,
  `Timeline` e `TreeView` cobrem seções, fichas, eventos e hierarquias.
- `BarList`, `Sparkline` e `Masonry` exibem distribuições, tendências e galerias;
  `Markdown` e `CodeBlock` exibem texto rico com links validados.
- `Kanban` e `Transfer` nunca mudam os dados sozinhos: você aplica o movimento
  (`applyKanbanMove`) ou o novo `value`.
- `FilterBar` produz `Filter[]`; `applyFilters` filtra em memória,
  `filtersToQueryParams` filtra no servidor e `filtersTo/FromSearchParams` levam tudo
  para a URL. `FilterPanel` + `useDraftFilters` cuidam de formulários de filtro fixos.

Para carregar a coleção de uma API, continue em
[Dados com /http e /query](../tutorial/data.md).
