import { fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { renderWithTempestProviders } from '../../../../services/testing';
import { AreaChart } from '../AreaChart';
import { BarChart } from '../BarChart';
import { valueDomain } from '../geometry';
import { LineChart } from '../LineChart';
import { PieChart } from '../PieChart';
import { RadarChart } from '../RadarChart';

type JsonNode = {
  type: string;
  props: Record<string, unknown>;
  children: (JsonNode | string)[] | null;
};

function findNodes(root: unknown, predicate: (node: JsonNode) => boolean): JsonNode[] {
  const out: JsonNode[] = [];
  const visit = (value: unknown) => {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    const node = value as JsonNode;
    if (typeof node.type === 'string' && predicate(node)) out.push(node);
    if (Array.isArray(node.children)) node.children.forEach(visit);
  };
  visit(root);
  return out;
}

const SAMPLE = [
  { ts: 1700000000000, p50: 10, p95: 20 },
  { ts: 1700003600000, p50: 15, p95: 30 },
];

describe('Chart enhancements (#89)', () => {
  it('extends valueDomain to include referenceLines above and below data', () => {
    expect(valueDomain(SAMPLE, ['p50'], false, [{ y: 100 }])).toEqual([0, 100]);
    expect(valueDomain(SAMPLE, ['p50'], false, [{ y: -25 }])).toEqual([-25, 15]);
  });

  it('formats x-axis ticks with xAxisFormatter and tooltip header with tooltipLabelFormatter', async () => {
    await renderWithTempestProviders(
      <LineChart
        data={SAMPLE}
        index="ts"
        categories={['p50']}
        width={320}
        height={240}
        xAxisFormatter={(raw) => `h-${String(raw).slice(-4)}`}
        tooltipLabelFormatter={(raw) => `tip-${String(raw).slice(-4)}`}
      />,
    );

    expect(screen.getByTestId('chart-band-0').props.accessibilityLabel).toContain('h-0000');
    await fireEvent.press(screen.getByTestId('chart-band-0'));
    expect(screen.getByText('tip-0000')).toBeOnTheScreen();
  });

  it('draws referenceLines with label and dashed stroke by default', async () => {
    const view = await renderWithTempestProviders(
      <AreaChart
        data={SAMPLE}
        index="ts"
        categories={['p50']}
        width={320}
        height={240}
        referenceLines={[{ y: 80, label: 'SLA 80', color: '#ff0000' }]}
      />,
    );

    const tree = view.toJSON();
    const lines = findNodes(tree, (node) => node.type === 'RNSVGLine');
    const refLine = lines.find((node) => Boolean(node.props.strokeDasharray));
    expect(refLine).toBeDefined();

    const spans = findNodes(tree, (node) => node.type === 'RNSVGTSpan');
    expect(spans.some((node) => node.props.content === 'SLA 80')).toBe(true);
  });

  it('applies seriesStyle dashed and strokeWidth to line/area strokes and legend swatch', async () => {
    const view = await renderWithTempestProviders(
      <LineChart
        data={SAMPLE}
        index="ts"
        categories={['p50', 'p95']}
        width={320}
        height={240}
        seriesStyle={{ p95: { dashed: true, strokeWidth: 3 } }}
      />,
    );

    const paths = findNodes(view.toJSON(), (node) => node.type === 'RNSVGPath');
    const dashedPath = paths.find((node) => Boolean(node.props.strokeDasharray));
    expect(dashedPath).toBeDefined();
    expect(dashedPath?.props.strokeWidth).toBe(3);

    const swatch = screen.getByTestId('chart-legend-swatch-p95');
    expect(JSON.stringify(swatch.props.style)).toContain('"borderStyle":"dashed"');
  });

  it('renders loading skeleton without mounting SVG for all five charts', async () => {
    const charts = [
      <AreaChart key="a" data={SAMPLE} index="ts" categories={['p50']} width={300} height={200} loading />,
      <BarChart key="b" data={SAMPLE} index="ts" categories={['p50']} width={300} height={200} loading />,
      <LineChart key="l" data={SAMPLE} index="ts" categories={['p50']} width={300} height={200} loading />,
      <PieChart key="p" data={SAMPLE} index="ts" category="p50" width={300} height={200} loading />,
      <RadarChart key="r" data={SAMPLE} index="ts" categories={['p50']} width={300} height={200} loading />,
    ];

    for (const chart of charts) {
      const view = await renderWithTempestProviders(chart);
      expect(screen.getByTestId('chart-loading')).toBeOnTheScreen();
      expect(findNodes(view.toJSON(), (node) => node.type === 'RNSVGSvgView')).toHaveLength(0);
    }
  });

  it('renders default or custom emptyState without mounting SVG when data is empty', async () => {
    const charts = [
      <AreaChart key="a" data={[]} index="ts" categories={['p50']} width={300} height={200} />,
      <BarChart key="b" data={[]} index="ts" categories={['p50']} width={300} height={200} />,
      <LineChart key="l" data={[]} index="ts" categories={['p50']} width={300} height={200} />,
      <PieChart key="p" data={[]} index="ts" category="p50" width={300} height={200} />,
      <RadarChart key="r" data={[]} index="ts" categories={['p50']} width={300} height={200} />,
    ];

    for (const chart of charts) {
      const view = await renderWithTempestProviders(chart);
      expect(screen.getByText('Sem dados para exibir')).toBeOnTheScreen();
      expect(findNodes(view.toJSON(), (node) => node.type === 'RNSVGSvgView')).toHaveLength(0);
    }

    await renderWithTempestProviders(
      <LineChart
        data={[]}
        index="ts"
        categories={['p50']}
        width={300}
        height={200}
        emptyState={<Text>Nada por aqui</Text>}
      />,
    );
    expect(screen.getByText('Nada por aqui')).toBeOnTheScreen();
  });
});
