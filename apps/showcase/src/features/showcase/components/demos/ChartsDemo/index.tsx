import { useState } from 'react';
import { View } from 'react-native';

import { useStyles, useTheme } from 'tempest-react-native-sdk';
import {
  AreaChart,
  BarChart,
  LineChart,
  PieChart,
  RadarChart,
  scaleSteps,
} from 'tempest-react-native-sdk/charts';
import {
  BarList,
  SegmentedControl,
  Sparkline,
  Switch,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('charts')!;

const SALES = [
  { ts: Date.UTC(2026, 11, 21, 9, 0), receita: 4200, custo: 2400 },
  { ts: Date.UTC(2026, 11, 21, 10, 0), receita: 5100, custo: 2800 },
  { ts: Date.UTC(2026, 11, 21, 11, 0), receita: 4700, custo: 3100 },
  { ts: Date.UTC(2026, 11, 21, 12, 0), receita: 6300, custo: 3300 },
  { ts: Date.UTC(2026, 11, 21, 13, 0), receita: 5900, custo: 3500 },
];

const formatHour = (raw: string | number) =>
  new Date(Number(raw)).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

const PLANS = [
  { label: 'Free', value: 128 },
  { label: 'Pro', value: 32 },
  { label: 'Team', value: 16 },
  { label: 'Enterprise', value: 8 },
  { label: 'Legacy', value: 4 },
];

const SKILLS = [
  { metric: 'Vel.', atual: 82, meta: 90 },
  { metric: 'Qual.', atual: 90, meta: 85 },
  { metric: 'Custo', atual: 68, meta: 80 },
  { metric: 'Escala', atual: 75, meta: 88 },
  { metric: 'Prazo', atual: 70, meta: 82 },
];

type Kind = 'bar' | 'line' | 'area';

const money = (value: number) => `R$ ${value.toLocaleString('pt-BR')}`;

/** Showcase for the charts module plus BarList and Sparkline. */
export function ChartsDemo() {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const [kind, setKind] = useState<Kind>('line');
  const [stack, setStack] = useState(false);
  const [loading, setLoading] = useState(false);
  const [empty, setEmpty] = useState(false);
  const Chart = kind === 'bar' ? BarChart : kind === 'line' ? LineChart : AreaChart;
  const shownSales = empty ? [] : SALES;
  const sequential = scaleSteps('sequential', theme);
  const diverging = scaleSteps('diverging', theme);

  const controls = (
    <View style={styles.controlGroup}>
      <ThemedText type="caption" themeColor="textMuted">
        Tipo de gráfico
      </ThemedText>
      <SegmentedControl
        value={kind}
        onChange={setKind}
        options={[
          { value: 'bar', label: 'Barras' },
          { value: 'line', label: 'Linhas' },
          { value: 'area', label: 'Áreas' },
        ]}
      />
      <Switch label="Empilhar séries" checked={stack} onChange={setStack} />
      <Switch label="Carregando (skeleton)" checked={loading} onChange={setLoading} />
      <Switch label="Sem dados (emptyState)" checked={empty} onChange={setEmpty} />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <Chart
          data={shownSales}
          index="ts"
          categories={['receita', 'custo']}
          labels={{ receita: 'Receita', custo: 'Custo' }}
          stack={kind === 'line' ? undefined : stack}
          height={240}
          loading={loading}
          valueFormatter={money}
          yAxisFormatter={(n) => `${n / 1000}k`}
          xAxisFormatter={formatHour}
          referenceLines={[{ y: 8000, label: 'Meta R$ 8k' }]}
          seriesStyle={kind === 'bar' ? undefined : { custo: { dashed: true, strokeWidth: 2 } }}
        />
        <PieChart data={PLANS} index="label" category="value" donut height={220} valueFormatter={(n) => `${n} contas`} />
        <RadarChart
          data={SKILLS}
          index="metric"
          categories={['atual', 'meta']}
          labels={{ atual: 'Atual', meta: 'Meta' }}
          height={240}
        />
        <View style={styles.row}>
          {sequential.map((color) => (
            <View key={color} style={{ flex: 1, height: 14, backgroundColor: color }} />
          ))}
        </View>
        <View style={styles.row}>
          {diverging.map((color) => (
            <View key={color} style={{ flex: 1, height: 14, backgroundColor: color }} />
          ))}
        </View>
        <BarList items={PLANS} showPercentage max={3} otherLabel="Outros" valueFormatter={(n) => `${n} contas`} />
        <View style={styles.row}>
          <ThemedText type="small">Últimos 7 dias</ThemedText>
          <Sparkline data={[3, 5, 4, 8, 6, 9, 11]} />
          <Sparkline data={[3, 5, 4, 8, 6, 9, 11]} variant="area" width={120} height={32} />
          <Sparkline data={[3, 5, 4, 8, 6, 9, 11]} variant="bar" />
        </View>
      </View>
    </PlaygroundFrame>
  );
}
