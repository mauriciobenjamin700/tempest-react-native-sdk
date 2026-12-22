import 'react-native-gesture-handler/jestSetup';
import { fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';

import { LiveRouteMap } from '../../../../services/geo/LiveRouteMap';
import { I18nProvider } from '../../../../services/i18n';
import { renderWithTempestProviders } from '../../../../services/testing';
import { LineChart } from '../../charts/LineChart';
import { DataList } from '../DataList';
import { DateRangePicker, RELATIVE_RANGE_PRESETS } from '../DateRangePicker';

const capturedPanConfigs: Record<string, unknown>[] = [];

jest.mock('react-native-gesture-handler', () => {
  const actual = jest.requireActual('react-native-gesture-handler');
  return {
    ...actual,
    usePanGesture: (config: Record<string, unknown>) => {
      capturedPanConfigs.push(config);
      return actual.usePanGesture(config);
    },
  };
});

describe('Tarefa 3 & 4 — regressions', () => {
  beforeEach(() => {
    capturedPanConfigs.length = 0;
  });

  it('falls back to built-in pt-BR and English tempest.* strings under an I18nProvider without them', async () => {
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

    await renderWithTempestProviders(
      <I18nProvider locale="en" messages={{ en: { 'app.hello': 'Hi' } }}>
        <LineChart data={[]} index="ts" categories={['v']} width={280} height={180} />
        <DateRangePicker
          value={{ start: null, end: null }}
          onChange={jest.fn()}
          presets={RELATIVE_RANGE_PRESETS}
          numberOfMonths={1}
        />
        <DataList
          items={[{ id: 'en1', label: 'Row 1' }]}
          keyExtractor={(item) => item.id}
          renderItem={(item) => item.label}
          renderExpanded={() => 'Detail'}
        />
      </I18nProvider>,
    );

    expect(screen.getByText('No data to display')).toBeOnTheScreen();
    expect(screen.getByText('Last hour')).toBeOnTheScreen();
    expect(screen.getByTestId('datalist-expand-en1').props.accessibilityLabel).toBe(
      'Show details for row 1',
    );
  });

  it('tracks ownPreset uncontrolled and carries clock to new start day', async () => {
    const onChange = jest.fn();
    await renderWithTempestProviders(
      <DateRangePicker
        value={{ start: new Date(2026, 5, 10, 8, 30), end: new Date(2026, 5, 12, 18, 0) }}
        onChange={onChange}
        presets={RELATIVE_RANGE_PRESETS}
        withTime
        numberOfMonths={2}
        defaultMonth={new Date(2026, 5, 1)}
      />,
    );

    await fireEvent.press(screen.getByTestId('date-range-preset-7d'));
    expect(screen.getByTestId('date-range-preset-7d').props.accessibilityState.selected).toBe(true);

    await fireEvent.press(screen.getAllByRole('button', { name: /15/ })[0]);
    const [newStartRange, newStartDetail] = onChange.mock.calls[1];
    expect(newStartDetail).toEqual({ preset: null });
    expect([newStartRange.start.getHours(), newStartRange.start.getMinutes()]).toEqual([8, 30]);
    expect(newStartRange.end).toBeNull();
  });

  it('uses custom expandLabel and does not mask DataList expanded panel children with container label', async () => {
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
    expect(screen.getByTestId('datalist-expanded-x').props.accessibilityLabel).toBeUndefined();
    expect(screen.getByText('Mais info')).toBeOnTheScreen();
  });

  it('announces LiveRouteMap ETA on iOS and configures pan with minDistance: 8 and panEnabled', async () => {
    const previousOS = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const announceSpy = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibility')
      .mockImplementation(() => undefined);

    const route = [
      { latitude: -23.5505, longitude: -46.6333 },
      { latitude: -23.555, longitude: -46.64 },
    ];
    const view = await renderWithTempestProviders(
      <LiveRouteMap route={route} etaLabel="Chegada em 5 min" panEnabled={false} />,
    );

    expect(capturedPanConfigs.some((cfg) => cfg.minDistance === 8 && cfg.enabled === false)).toBe(
      true,
    );

    await view.rerender(
      <LiveRouteMap route={route} etaLabel="Chegada em 4 min" panEnabled={false} />,
    );
    expect(announceSpy).toHaveBeenCalledWith('Chegada em 4 min');

    announceSpy.mockRestore();
    Object.defineProperty(Platform, 'OS', { value: previousOS, configurable: true });
  });
});
