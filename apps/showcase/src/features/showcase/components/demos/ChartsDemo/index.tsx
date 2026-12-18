import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { AreaChart, BarChart, LineChart, PieChart } from 'tempest-react-native-sdk/charts';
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
  { month: 'Jan', receita: 4200, custo: 2400 },
  { month: 'Fev', receita: 5100, custo: 2800 },
  { month: 'Mar', receita: 4700, custo: 3100 },
  { month: 'Abr', receita: 6300, custo: 3300 },
  { month: 'Mai', receita: 5900, custo: 3500 },
];

const PLANS = [
  { label: 'Free', value: 128 },
  { label: 'Pro', value: 32 },
  { label: 'Team', value: 16 },
  { label: 'Enterprise', value: 8 },
  { label: 'Legacy', value: 4 },
];

type Kind = 'bar' | 'line' | 'area';

const money = (value: number) => `R$ ${value.toLocaleString('pt-BR')}`;

/** Showcase for the charts module plus BarList and Sparkline. */
export function ChartsDemo() {
  const styles = useStyles(createStyles);
  const [kind, setKind] = useState<Kind>('bar');
  const [stack, setStack] = useState(false);
  const Chart = kind === 'bar' ? BarChart : kind === 'line' ? LineChart : AreaChart;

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
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <Chart
          data={SALES}
          index="month"
          categories={['receita', 'custo']}
          labels={{ receita: 'Receita', custo: 'Custo' }}
          stack={stack}
          height={240}
          valueFormatter={money}
          yAxisFormatter={(n) => `${n / 1000}k`}
        />
        <PieChart data={PLANS} index="label" category="value" donut height={220} valueFormatter={(n) => `${n} contas`} />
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
