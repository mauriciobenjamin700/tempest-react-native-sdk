# Gráficos (`/charts`)

Gráficos transformam números em forma: uma tendência que sobe, uma fatia que domina, um
eixo onde uma série cruza a outra. O SDK traz cinco componentes temados — `AreaChart`,
`BarChart`, `LineChart`, `PieChart` e `RadarChart` — que recebem **dados tabulares
simples** (um array de objetos) e cuidam de eixos, grade, legenda, tooltip e cores.

Você não monta eixo nem tooltip na mão: passa `data`, diz qual chave é o eixo (`index`) e
quais chaves viram séries (`categories`), e o componente faz o resto.

```tsx
import { AreaChart, BarChart, LineChart, PieChart, RadarChart } from 'tempest-react-native-sdk/charts';
```

## Instalação

Os gráficos são desenhados com `react-native-svg`, que é **peer dependency obrigatória** do
SDK (não há `recharts` no nativo). Se o seu app ainda não tem:

```bash
npx expo install react-native-svg
```

!!! info "Diferença do web"
    No `tempest-react-sdk` os gráficos embrulham o `recharts` (peer opcional, pesado). No
    nativo eles são SVG puro desenhado pelo próprio SDK, com **os mesmos nomes de props e os
    mesmos defaults**. O que muda:

    - `className` vira `style`;
    - o tooltip abre com **toque** numa categoria (não existe hover em tela de toque) e fecha
      com um segundo toque;
    - `yAxisWidth="auto"` **estima** a largura pelo tamanho do texto, porque React Native não
      mede texto de forma síncrona;
    - não há animação de entrada.

!!! warning "`BarList` e `Sparkline` ainda não existem no nativo"
    O web tem `BarList` e `Sparkline` na entrada raiz. No nativo os dois estão **pendentes**
    (veja a [paridade](../parity.md)). Até lá, para um ranking use um `BarChart` com
    `showGrid={false}` e, para uma tendência inline, um `LineChart` pequeno
    (`height={48}`, `showLegend={false}`, `showGrid={false}`, `showTooltip={false}`).

## O formato dos dados: `ChartData`

Todo gráfico recebe `ChartData`, um `Record<string, string | number>[]`: cada linha mapeia
uma chave para um rótulo (string) ou um valor (número). Uma célula ausente ou não numérica
vira "sem valor" — a linha se interrompe nela e o tooltip mostra `—`. Strings numéricas como
`"12"` são aceitas, porque APIs JSON às vezes mandam números assim.

## A família cartesiana: Area, Bar, Line

`AreaChart`, `BarChart` e `LineChart` compartilham a **mesma** interface de props. Aprenda
uma e você sabe as três — troca só o nome do componente.

- `data` — suas linhas.
- `index` — a chave que vira o **eixo X** (meses, dias, nomes…).
- `categories` — as chaves que viram **séries** (uma área, barra ou linha cada).

### BarChart

```tsx
import { BarChart } from 'tempest-react-native-sdk/charts';

const faturamento = [
  { mes: 'Jan', receita: 12000, custo: 8000 },
  { mes: 'Fev', receita: 15000, custo: 9000 },
  { mes: 'Mar', receita: 18000, custo: 9500 },
  { mes: 'Abr', receita: 21000, custo: 11000 },
];

export function FaturamentoMensal() {
  return (
    <BarChart
      data={faturamento}
      index="mes"
      categories={['receita', 'custo']}
      labels={{ receita: 'Receita', custo: 'Custo' }}
      valueFormatter={(v) => `R$ ${v.toLocaleString('pt-BR')}`}
      height={320}
    />
  );
}
```

Duas séries agrupadas lado a lado por mês. O `valueFormatter` formata os números no tooltip
**e** no eixo Y; `labels` troca o nome exibido na legenda e no tooltip sem mexer na chave do
dado.

### LineChart

Mesma forma de dados, mesmo `index` e `categories` — só muda o componente:

```tsx
import { LineChart } from 'tempest-react-native-sdk/charts';

const visitas = [
  { dia: 'Seg', organico: 320, pago: 120 },
  { dia: 'Ter', organico: 410, pago: 150 },
  { dia: 'Qua', organico: 380, pago: 90 },
  { dia: 'Qui', organico: 520, pago: 200 },
  { dia: 'Sex', organico: 610, pago: 240 },
];

export function VisitasDaSemana() {
  return <LineChart data={visitas} index="dia" categories={['organico', 'pago']} />;
}
```

Cada série é uma curva monotônica (a mesma `type="monotone"` do recharts): suave, mas sem
"passar do ponto". Um valor ausente **quebra** a linha, como o recharts sem `connectNulls`.

!!! warning "`stack` no `LineChart` está depreciado"
    `LineChartProps` ainda aceita `stack` por compatibilidade dentro da série 0.x, mas a prop
    é `@deprecated`: no web o `Line` do recharts não empilha. Para séries empilhadas use
    `AreaChart` ou `BarChart`.

### AreaChart (com `stack`)

```tsx
import { AreaChart } from 'tempest-react-native-sdk/charts';

const visitas = [
  { dia: 'Seg', organico: 320, pago: 120 },
  { dia: 'Ter', organico: 410, pago: 150 },
  { dia: 'Qua', organico: 380, pago: 90 },
];

export function VisitasEmpilhadas() {
  return <AreaChart data={visitas} index="dia" categories={['organico', 'pago']} stack />;
}
```

Cada área é preenchida com 30% de opacidade; com `stack` cada uma se apoia na anterior e o
topo mostra o total.

### Referência das props cartesianas

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `data` | `ChartData` | — | Linhas a plotar. |
| `index` | `string` | — | Chave da linha usada no eixo X. |
| `categories` | `string[]` | — | Chaves plotadas, uma série cada. |
| `colors` | `string[]` | `DEFAULT_CHART_COLORS` | Cores das séries, em ciclo. |
| `labels` | `Record<string, string>` | — | Nome exibido por série (legenda e tooltip). |
| `height` | `number` | `300` | Altura em pixels. |
| `width` | `number` | largura do pai | Largura fixa; omitida, o gráfico ocupa o pai. |
| `stack` | `boolean` | `false` | Empilha as séries (Area e Bar). |
| `showLegend` | `boolean` | `true` | Mostra a legenda. |
| `showGrid` | `boolean` | `true` | Mostra as linhas de grade. |
| `showTooltip` | `boolean` | `true` | Mostra os valores da categoria tocada. |
| `valueFormatter` | `(value: number) => string` | `String` | Formata valores no tooltip e no eixo Y. |
| `yAxisWidth` | `number \| 'auto'` | `'auto'` | Largura do eixo Y; `'auto'` estima pelo rótulo mais largo. |
| `yAxisFormatter` | `(value: number) => string` | `valueFormatter` | Formata só os ticks do eixo Y. |
| `xAxisFormatter` | `(value: string \| number) => string` | `String` | Formata os ticks do eixo X a partir do valor cru de `index`. |
| `tooltipLabelFormatter` | `(value: string \| number) => string` | `xAxisFormatter` | Formata o título do tooltip. |
| `referenceLines` | `ChartReferenceLine[]` | — | Linhas horizontais de referência. |
| `seriesStyle` | `Record<string, ChartSeriesStyle>` | — | Traço por série (só Area e Line). |
| `loading` | `boolean` | `false` | Mostra um skeleton do mesmo tamanho. |
| `emptyState` | `ReactNode` | `EmptyState` padrão | O que mostrar quando `data` está vazio. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner (substitui o `className` do web). |

`BarChart` recebe todas, menos `seriesStyle` (barras não têm traço).

### Série temporal: eixo X, linha de referência e estilo por série

Para séries temporais, guarde o **timestamp numérico** em `data` e formate só na exibição.
`xAxisFormatter` e `tooltipLabelFormatter` recebem o valor cru do `index`:

```tsx
import { LineChart, type ChartData } from 'tempest-react-native-sdk/charts';

const DIA_MS = 86_400_000;
const latencia: ChartData = [0, 1, 2, 3, 4, 5, 6].map((i) => ({
  dia: Date.UTC(2026, 11, 14) + i * DIA_MS,
  p50: 120 + i * 4,
  p95: 310 - i * 6,
}));

const diaCurto = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' });
const diaLongo = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' });

export function LatenciaDaSemana() {
  return (
    <LineChart
      data={latencia}
      index="dia"
      categories={['p50', 'p95']}
      xAxisFormatter={(v) => diaCurto.format(Number(v))}
      tooltipLabelFormatter={(v) => diaLongo.format(Number(v))}
      referenceLines={[{ y: 300, label: 'SLO 300 ms', color: '#dc2626' }]}
      seriesStyle={{ p95: { dashed: true, strokeWidth: 1.5 } }}
      valueFormatter={(v) => `${v} ms`}
      yAxisFormatter={(v) => `${v}`}
      yAxisWidth={48}
    />
  );
}
```

`ChartReferenceLine`:

| Campo | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `y` | `number` | — | Posição no eixo de valor. O domínio cresce para incluí-la. |
| `label` | `string` | — | Texto desenhado na ponta direita, acima da linha. |
| `color` | `string` | cor do eixo | Cor literal da linha. |
| `dashed` | `boolean` | `true` | Linha tracejada. |

`ChartSeriesStyle`:

| Campo | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `dashed` | `boolean` | `false` | Traço tracejado; o marcador da legenda acompanha. |
| `strokeWidth` | `number` | `2` | Espessura do traço em pixels. |

!!! tip "Crie o `Intl.DateTimeFormat` fora do componente"
    Um formatter construído a cada render custa caro numa lista de gráficos. Declare-o no
    nível do módulo, como no exemplo.

## Carregando e vazio

Todo gráfico aceita `loading` e `emptyState`:

```tsx
import { Text } from 'react-native';

import { AreaChart, type ChartData } from 'tempest-react-native-sdk/charts';

export function ReceitaComEstados({ data, loading }: { data: ChartData; loading: boolean }) {
  return (
    <AreaChart
      data={data}
      index="mes"
      categories={['receita']}
      loading={loading}
      emptyState={<Text>Nenhuma venda no período.</Text>}
    />
  );
}
```

- `loading` desenha um skeleton com a mesma `height` (e `width`, se fixa), então o layout
  não pula quando os dados chegam. **Vence** `emptyState`.
- Sem `emptyState`, um `data` vazio mostra o `EmptyState` do SDK com o título traduzido de
  `tempest.charts.empty`.

## PieChart

`PieChart` tem uma interface própria: uma fatia por linha, com `category` (a chave do valor)
e `index` (a chave do nome).

```tsx
import { PieChart } from 'tempest-react-native-sdk/charts';

const planos = [
  { plano: 'Free', usuarios: 1200 },
  { plano: 'Pro', usuarios: 430 },
  { plano: 'Enterprise', usuarios: 85 },
];

export function UsuariosPorPlano() {
  return (
    <PieChart
      data={planos}
      index="plano"
      category="usuarios"
      donut
      valueFormatter={(v) => `${v} usuários`}
    />
  );
}
```

As fatias começam às 12 horas e seguem no sentido horário. O raio externo é 80% da metade
disponível; com `donut`, o interno é 60% do externo (os mesmos `outerRadius="80%"` e
`innerRadius="60%"` do web). Linhas com valor zero ou negativo não desenham fatia, mas
mantêm a cor na legenda.

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `data` | `ChartData` | — | Linhas, uma fatia cada. |
| `category` | `string` | — | Chave do valor numérico da fatia. |
| `index` | `string` | — | Chave do nome da fatia. |
| `colors` | `string[]` | `DEFAULT_CHART_COLORS` | Cores das fatias, em ciclo. |
| `height` | `number` | `300` | Altura em pixels. |
| `width` | `number` | largura do pai | Largura fixa. |
| `donut` | `boolean` | `false` | Desenha um anel em vez de pizza cheia. |
| `showLegend` | `boolean` | `true` | Mostra a legenda. |
| `showTooltip` | `boolean` | `true` | Mostra o valor da fatia tocada. |
| `valueFormatter` | `(value: number) => string` | `String` | Formata o valor no tooltip. |
| `loading` | `boolean` | `false` | Skeleton do mesmo tamanho. |
| `emptyState` | `ReactNode` | `EmptyState` padrão | Conteúdo quando `data` está vazio. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

!!! info "Acessibilidade"
    O SVG da pizza tem `accessibilityRole="image"` com um rótulo que lê cada fatia e seu
    valor, e cada item da legenda é um botão acessível que abre o tooltip. No web (via
    react-native-web) a fatia responde a clique; no Android e no iOS, toque na fatia ou na
    legenda.

## RadarChart

Compara várias séries em vários eixos ao mesmo tempo — perfil de habilidades, avaliação de
fornecedores. Usa as props cartesianas: cada linha de `data` é um **eixo angular** (rotulado
por `index`) e cada entrada de `categories` é um polígono.

```tsx
import { RadarChart } from 'tempest-react-native-sdk/charts';

const habilidades = [
  { eixo: 'Front-end', ana: 9, bruno: 6 },
  { eixo: 'Back-end', ana: 6, bruno: 9 },
  { eixo: 'Mobile', ana: 8, bruno: 5 },
  { eixo: 'DevOps', ana: 4, bruno: 8 },
  { eixo: 'Dados', ana: 7, bruno: 7 },
];

export function PerfilDoTime() {
  return (
    <RadarChart
      data={habilidades}
      index="eixo"
      categories={['ana', 'bruno']}
      labels={{ ana: 'Ana', bruno: 'Bruno' }}
      height={320}
    />
  );
}
```

O `RadarChart` usa `data`, `index`, `categories`, `colors`, `height`, `width`,
`showLegend`, `showGrid`, `showTooltip`, `valueFormatter`, `labels`, `loading`,
`emptyState` e `style`. As props de eixo cartesiano (`stack`, `yAxisWidth`,
`xAxisFormatter`, `referenceLines`…) são aceitas pelo tipo, mas ignoradas. O tooltip abre
ao tocar num vértice.

## Cores e tema

Sem `colors`, as séries usam `DEFAULT_CHART_COLORS` — seis cores bem distintas (azul,
verde, âmbar, violeta, rosa, ciano), os mesmos valores do web. Grade e eixos seguem o tema
ativo (`border` e `textMuted`), então o gráfico acompanha claro/escuro sem nada extra.

Para usar a cor da marca, leia do tema:

```tsx
import { useTheme } from 'tempest-react-native-sdk';
import { BarChart } from 'tempest-react-native-sdk/charts';

const faturamento = [
  { mes: 'Jan', receita: 12000, custo: 8000 },
  { mes: 'Fev', receita: 15000, custo: 9000 },
];

export function CoresDaMarca() {
  const theme = useTheme();
  return (
    <BarChart
      data={faturamento}
      index="mes"
      categories={['receita', 'custo']}
      colors={[theme.colors.primary, '#94a3b8']}
    />
  );
}
```

### Os hooks de cor

Montando uma legenda ou um gráfico próprio, use os mesmos hooks que os componentes usam:

| Símbolo | Retorno | Descrição |
| --- | --- | --- |
| `DEFAULT_CHART_COLORS` | `string[]` | A paleta padrão de seis cores. |
| `useChartColors(explicit?)` | `string[]` | `explicit` quando não vazio; senão `DEFAULT_CHART_COLORS`. |
| `useChartChrome()` | `ChartChrome` | `{ grid, axis }` lidos do tema ativo. |

```tsx
import { Text, View } from 'react-native';

import { DEFAULT_CHART_COLORS, useChartChrome, useChartColors } from 'tempest-react-native-sdk/charts';

export function LegendaManual({ colors }: { colors?: string[] }) {
  const palette = useChartColors(colors);
  const chrome = useChartChrome();
  return (
    <View style={{ flexDirection: 'row', gap: 8, borderColor: chrome.grid, borderWidth: 1 }}>
      {palette.map((color) => (
        <View key={color} style={{ width: 12, height: 12, backgroundColor: color }} />
      ))}
      <Text style={{ color: chrome.axis }}>{DEFAULT_CHART_COLORS.length} cores</Text>
    </View>
  );
}
```

!!! info "Diferença do web"
    No web `useChartColors` recebe um `element` para resolver tokens CSS
    (`--tempest-chart-*`) com escopo. React Native não tem variáveis CSS: o hook só aceita a
    lista explícita, e uma lista vazia cai na paleta padrão (ciclar sobre zero cores não
    pintaria nada).

## Escala contínua: magnitude e polaridade

Quando a cor **codifica um valor** — um heatmap, um mapa coroplético, um tier — use as
escalas. Cada uma devolve uma função `valor → cor hex`.

### `sequentialScale` — magnitude

```tsx
import { View } from 'react-native';

import { useTheme } from 'tempest-react-native-sdk';
import { sequentialScale } from 'tempest-react-native-sdk/charts';

const ocupacao = [
  { sala: 'A', seg: 12, ter: 48, qua: 95 },
  { sala: 'B', seg: 3, ter: 60, qua: 77 },
];

export function MapaDeOcupacao() {
  const theme = useTheme();
  const cor = sequentialScale({ min: 0, max: 100, theme });
  return (
    <View style={{ gap: 4 }}>
      {ocupacao.map((linha) => (
        <View key={linha.sala} style={{ flexDirection: 'row', gap: 4 }}>
          {[linha.seg, linha.ter, linha.qua].map((valor, i) => (
            <View key={i} style={{ width: 40, height: 40, backgroundColor: cor(valor) }} />
          ))}
        </View>
      ))}
    </View>
  );
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `min` | `number` | — | Menor valor dos dados. |
| `max` | `number` | — | Maior valor dos dados. |
| `ordinal` | `boolean` | `false` | Pula os degraus que somem contra a superfície; use em tiers e etapas de funil. |
| `theme` | `AppTheme \| 'light' \| 'dark'` | `'light'` | Tema (ou modo) cuja rampa é usada. |

A rampa tem `SEQUENTIAL_STEP_COUNT` (7) degraus. Com `ordinal`, começa em
`ORDINAL_START_STEP` (3), o primeiro com contraste de 2:1 contra a superfície. Um domínio
invertido é tolerado; um domínio vazio (`min === max`) cai no degrau do meio; um valor não
finito cai no primeiro.

### `divergingScale` — polaridade

Para valores que se afastam de um centro neutro (variação contra a meta, saldo):

```tsx
import { Text, View } from 'react-native';

import { useTheme } from 'tempest-react-native-sdk';
import { divergingScale, scaleSteps, sequentialScale } from 'tempest-react-native-sdk/charts';

export function VariacaoContraMeta() {
  const theme = useTheme();
  const cor = divergingScale({ min: -30, max: 80, center: 0, theme });
  const tiers = sequentialScale({ min: 1, max: 4, ordinal: true, theme: 'dark' });
  const legenda = scaleSteps('diverging', theme);
  return (
    <View style={{ flexDirection: 'row' }}>
      {[-30, -5, 0, 20, 80].map((v) => (
        <View key={v} style={{ flex: 1, height: 24, backgroundColor: cor(v) }} />
      ))}
      <View style={{ width: 12, height: 12, backgroundColor: tiers(2) }} />
      <Text>{legenda.length}</Text>
    </View>
  );
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `min` | `number` | — | Menor valor dos dados. |
| `max` | `number` | — | Maior valor dos dados. |
| `center` | `number` | `0` | O valor que significa "sem desvio". |
| `theme` | `AppTheme \| 'light' \| 'dark'` | `'light'` | Tema (ou modo) cuja rampa é usada. |

A rampa tem `DIVERGING_STEP_COUNT` (9) degraus, com o neutro no meio. Cada braço é escalado
pela **própria** distância ao centro: num domínio `-30…80`, `-30` usa o azul mais forte,
mesmo sendo menor em módulo que `80`.

### `scaleSteps` e as paletas

`scaleSteps(kind, theme?)` devolve todos os degraus em ordem (mais claro/frio primeiro), para
desenhar uma legenda. As rampas cruas estão em `SEQUENTIAL_SCALE_PALETTES` e
`DIVERGING_SCALE_PALETTES`, indexadas por `'light'` e `'dark'`.

!!! warning "Passe o `theme`"
    Sem `theme`, as escalas usam a rampa **clara**. No modo escuro isso deixa os degraus
    baixos quase invisíveis contra o fundo. Passe `useTheme()` (ou o modo) sempre.

!!! info "Diferença do web"
    No web as escalas devolvem `var(--tempest-chart-sequential-N)`. React Native não tem
    variáveis CSS, então aqui elas devolvem o **hex resolvido** da rampa do tema — por isso
    recebem `theme`.

## Responsivo por padrão, fixo quando preciso

Sem `width`, o gráfico mede o pai (`onLayout`) e ocupa toda a largura; só `height` é fixa
(300 por padrão). Passe `width` quando o gráfico precisa de um tamanho exato — dentro de um
`ScrollView` horizontal, por exemplo, onde "a largura do pai" não está definida.

## Recapitulando

- Importe de `tempest-react-native-sdk/charts`; tudo é desenhado com `react-native-svg`.
- `AreaChart`, `BarChart` e `LineChart` compartilham `data`/`index`/`categories` e as
  mesmas props; `PieChart` usa `category` + `index`; `RadarChart` usa as props cartesianas
  sem os eixos.
- `xAxisFormatter`, `tooltipLabelFormatter`, `referenceLines` e `seriesStyle` cobrem séries
  temporais; `loading` e `emptyState` cobrem os estados.
- Tooltip abre com toque; `yAxisWidth="auto"` estima; sem animação de entrada.
- `sequentialScale`/`divergingScale`/`scaleSteps` devolvem hex do tema — passe `theme`.
- `stack` no `LineChart` está depreciado; `BarList` e `Sparkline` ainda não existem no
  nativo.
