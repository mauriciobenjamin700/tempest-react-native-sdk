import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { DEFAULT_CHART_COLORS } from '@/shared/components/charts/palette';

import { BarList } from '../index';
import { buildBarListRows } from '../model';

const PLANS = [
  { label: 'Free', value: 128 },
  { label: 'Pro', value: 32 },
  { label: 'Team', value: 16 },
  { label: 'Enterprise', value: 8 },
  { label: 'Legacy', value: 4 },
];

const rowNames = (items: { props: { accessibilityLabel?: string } }[]) =>
  items.map((item) => item.props.accessibilityLabel);

describe('BarList', () => {
  test('ranks descending by default and reads each row as one sentence', async () => {
    const { getAllByTestId } = await render(<BarList items={[PLANS[1], PLANS[0]]} />);
    expect(rowNames(getAllByTestId('bar-list-item'))).toEqual(['Free, 128', 'Pro, 32']);
  });

  test('sort asc and none', async () => {
    const { getAllByTestId, rerender } = await render(<BarList items={PLANS.slice(0, 3)} sort="asc" />);
    expect(rowNames(getAllByTestId('bar-list-item'))).toEqual(['Team, 16', 'Pro, 32', 'Free, 128']);
    await rerender(<BarList items={[PLANS[2], PLANS[0]]} sort="none" />);
    expect(rowNames(getAllByTestId('bar-list-item'))).toEqual(['Team, 16', 'Free, 128']);
  });

  test('formats values and shows the share of the total', async () => {
    const { getAllByTestId, getByText } = await render(
      <BarList items={PLANS.slice(0, 2)} valueFormatter={(n) => `${n} ativos`} showPercentage />
    );
    expect(rowNames(getAllByTestId('bar-list-item'))).toEqual(['Free, 128 ativos, 80%', 'Pro, 32 ativos, 20%']);
    expect(getByText(/80%/)).toBeTruthy();
  });

  test('widest bar fills the track, others scale to it, per-item color wins', async () => {
    const { getAllByTestId } = await render(
      <BarList items={[{ label: 'A', value: 50 }, { label: 'B', value: 25, color: '#123456' }]} />
    );
    const fills = getAllByTestId('bar-list-fill', { includeHiddenElements: true }).map((node) => StyleSheet.flatten(node.props.style));
    expect(fills[0].width).toBe('100%');
    expect(fills[0].backgroundColor).toBe(DEFAULT_CHART_COLORS[0]);
    expect(fills[1].width).toBe('50%');
    expect(fills[1].backgroundColor).toBe('#123456');
  });

  test('max with otherLabel aggregates the remainder', async () => {
    const { getAllByTestId } = await render(<BarList items={PLANS} max={2} otherLabel="Outros" />);
    expect(rowNames(getAllByTestId('bar-list-item'))).toEqual(['Free, 128', 'Pro, 32', 'Outros, 28']);
  });
});

describe('buildBarListRows', () => {
  test('keeps a single leftover row by name and ignores non-positive max', () => {
    expect(buildBarListRows({ items: PLANS.slice(0, 3), max: 2, otherLabel: 'Outros' }).map((r) => r.label)).toEqual([
      'Free',
      'Pro',
      'Team',
    ]);
    expect(buildBarListRows({ items: PLANS, max: 0 })).toHaveLength(5);
  });

  test('reports 0% for an all-zero list and no bar for negatives', () => {
    expect(buildBarListRows({ items: [{ label: 'a', value: 0 }] })[0]).toMatchObject({ percentage: 0, width: 0 });
    const rows = buildBarListRows({ items: [{ label: 'a', value: 10 }, { label: 'b', value: -5 }] });
    expect(rows[1]).toMatchObject({ value: -5, percentage: 0, width: 0 });
    expect(rows[0].percentage).toBe(100);
  });

  test('drops non-finite values', () => {
    expect(buildBarListRows({ items: [{ label: 'a', value: Number.NaN }, { label: 'b', value: 1 }] })).toHaveLength(1);
  });
});
