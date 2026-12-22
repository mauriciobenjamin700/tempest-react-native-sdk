import { fireEvent, screen } from '@testing-library/react-native';

import { I18nProvider } from '../../../../services/i18n';
import { renderWithTempestProviders } from '../../../../services/testing';
import { LineChart } from '../../charts/LineChart';
import { DataList } from '../DataList';
import { DateRangePicker, RELATIVE_RANGE_PRESETS } from '../DateRangePicker';

describe('Tarefa 3 — regressions', () => {
  it('falls back to built-in tempest.* strings under an I18nProvider without them', async () => {
    await renderWithTempestProviders(
      <I18nProvider locale="pt-BR" messages={{ 'pt-BR': { 'app.hello': 'Olá' } }}>
        <LineChart data={[]} index="ts" categories={['v']} width={280} height={180} />
        <DateRangePicker
          value={{ start: null, end: null }}
          onChange={jest.fn()}
          presets={RELATIVE_RANGE_PRESETS}
          numberOfMonths={1}
        />
        <DataList
          items={[{ id: 'abc', label: 'Linha 1' }]}
          keyExtractor={(item) => item.id}
          renderItem={(item) => item.label}
          renderExpanded={() => 'Detalhe'}
        />
      </I18nProvider>,
    );

    expect(screen.getByText('Sem dados para exibir')).toBeOnTheScreen();
    expect(screen.getByText('Última hora')).toBeOnTheScreen();
    expect(screen.getByTestId('datalist-expand-abc').props.accessibilityLabel).toBe(
      'Mostrar detalhes da linha 1',
    );
  });

  it('tracks ownPreset uncontrolled and preserves clock hours when picking another day with withTime', async () => {
    const onChange = jest.fn();
    await renderWithTempestProviders(
      <DateRangePicker
        value={{ start: new Date(2026, 5, 10, 8, 30), end: null }}
        onChange={onChange}
        presets={RELATIVE_RANGE_PRESETS}
        withTime
        numberOfMonths={1}
        defaultMonth={new Date(2026, 5, 1)}
      />,
    );

    await fireEvent.press(screen.getByTestId('date-range-preset-7d'));
    expect(screen.getByTestId('date-range-preset-7d').props.accessibilityState.selected).toBe(true);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ start: expect.any(Date), end: expect.any(Date) }),
      { preset: '7d' },
    );

    await fireEvent.press(screen.getByRole('button', { name: /15/ }));
    const [nextRange, detail] = onChange.mock.calls[1];
    expect(detail).toEqual({ preset: null });
    expect([nextRange.start.getHours(), nextRange.start.getMinutes()]).toEqual([8, 30]);
    expect([nextRange.end.getHours(), nextRange.end.getMinutes()]).toEqual([23, 59]);
    expect(screen.getByTestId('date-range-preset-7d').props.accessibilityState.selected).toBe(false);
  });

  it('uses custom expandLabel and tempest.dataTable.details on DataList expanded panel', async () => {
    await renderWithTempestProviders(
      <DataList
        items={[{ id: 'x', label: 'Item X' }]}
        keyExtractor={(item) => item.id}
        renderItem={(item) => item.label}
        renderExpanded={() => 'Mais info'}
        expandLabel={(_, index) => `Abrir item ${index + 1}`}
      />,
    );

    const toggle = screen.getByTestId('datalist-expand-x');
    expect(toggle.props.accessibilityLabel).toBe('Abrir item 1');
    await fireEvent.press(toggle);
    expect(screen.getByTestId('datalist-expanded-x').props.accessibilityLabel).toBe('Detalhes');
  });
});
