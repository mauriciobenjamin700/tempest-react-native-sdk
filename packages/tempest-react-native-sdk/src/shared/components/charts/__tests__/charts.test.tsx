import { fireEvent, render } from '@testing-library/react-native';

import { AreaChart } from '../AreaChart';
import { BarChart } from '../BarChart';
import { DEFAULT_CHART_COLORS, useChartColors } from '../palette';
import { LineChart } from '../LineChart';
import { PieChart } from '../PieChart';

const data = [
  { month: 'Jan', revenue: 100, cost: 40 },
  { month: 'Fev', revenue: 150, cost: 60 },
  { month: 'Mar', revenue: 120, cost: 80 },
];

describe('charts', () => {
  test.each([
    ['BarChart', BarChart],
    ['LineChart', LineChart],
    ['AreaChart', AreaChart],
  ])('%s opens a tooltip with every series value when a category is tapped', async (_, Chart) => {
    const { getByRole, getByTestId, queryByTestId, getByText } = await render(
      <Chart
        data={data}
        index="month"
        categories={['revenue', 'cost']}
        width={320}
        labels={{ revenue: 'Receita' }}
        valueFormatter={(n) => `R$ ${n}`}
      />
    );

    expect(queryByTestId('chart-tooltip')).toBeNull();
    const band = getByRole('button', { name: 'Fev: Receita R$ 150, cost R$ 60' });
    await fireEvent.press(band);
    const tooltip = getByTestId('chart-tooltip');
    expect(tooltip).toBeTruthy();
    expect(getByText('R$ 150')).toBeTruthy();
    expect(getByText('R$ 60')).toBeTruthy();
    expect(getByText('Fev')).toBeTruthy();

    await fireEvent.press(band);
    expect(queryByTestId('chart-tooltip')).toBeNull();
  });

  test('legend shows display names and can be hidden', async () => {
    const { getByText, queryByText, rerender } = await render(
      <BarChart data={data} index="month" categories={['revenue']} width={300} labels={{ revenue: 'Receita' }} />
    );
    expect(getByText('Receita')).toBeTruthy();
    await rerender(<BarChart data={data} index="month" categories={['revenue']} width={300} showLegend={false} labels={{ revenue: 'Receita' }} />);
    expect(queryByText('Receita')).toBeNull();
  });

  test('showTooltip={false} disables the category buttons', async () => {
    const { getByTestId, queryByTestId } = await render(
      <LineChart data={data} index="month" categories={['revenue']} width={300} showTooltip={false} />
    );
    await fireEvent.press(getByTestId('chart-band-0'));
    expect(queryByTestId('chart-tooltip')).toBeNull();
  });

  test('measures its width when none is given', async () => {
    const { getByTestId, queryByTestId } = await render(
      <AreaChart data={data} index="month" categories={['revenue']} />
    );
    expect(queryByTestId('chart-band-0')).toBeNull();
    await fireEvent(getByTestId('chart-frame'), 'layout', { nativeEvent: { layout: { width: 300, height: 320 } } });
    expect(getByTestId('chart-band-0')).toBeTruthy();
  });

  test('PieChart toggles a slice tooltip from its legend entry', async () => {
    const plans = [
      { plan: 'Free', users: 128 },
      { plan: 'Pro', users: 32 },
    ];
    const { getByRole, getByTestId, queryByTestId } = await render(
      <PieChart data={plans} index="plan" category="users" width={240} donut valueFormatter={(n) => `${n} ativos`} />
    );
    await fireEvent.press(getByRole('button', { name: 'Pro: 32 ativos' }));
    expect(getByTestId('chart-tooltip')).toHaveTextContent(/Pro.*32 ativos/);
    await fireEvent.press(getByRole('button', { name: 'Pro: 32 ativos' }));
    expect(queryByTestId('chart-tooltip')).toBeNull();
  });

  test('useChartColors falls back to the default palette', () => {
    expect(useChartColors()).toBe(DEFAULT_CHART_COLORS);
    expect(useChartColors([])).toBe(DEFAULT_CHART_COLORS);
    expect(useChartColors(['#000'])).toEqual(['#000']);
  });
});
