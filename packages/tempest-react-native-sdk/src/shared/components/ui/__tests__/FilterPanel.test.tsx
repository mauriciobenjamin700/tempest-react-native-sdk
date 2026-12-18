import { act, fireEvent, render } from '@testing-library/react-native';
import { useEffect } from 'react';
import { Platform, Text } from 'react-native';

import { FilterPanel } from '../FilterPanel';
import { panelColumns } from '../FilterPanel/grid';

describe('panelColumns', () => {
  test('fits as many fields of minFieldWidth as the width allows', () => {
    expect(panelColumns(0, 192, 12)).toBe(1);
    expect(panelColumns(360, 192, 12)).toBe(1);
    expect(panelColumns(400, 192, 12)).toBe(2);
    expect(panelColumns(1000, 192, 12)).toBe(4);
    expect(panelColumns(1000, 192, 12, 2)).toBe(2);
  });
});

describe('FilterPanel', () => {
  test('renders a search region with the default title and fires clear and apply', async () => {
    const onClear = jest.fn();
    const onApply = jest.fn();
    const { getByRole, getByText, getByTestId } = await render(
      <FilterPanel testID="panel" onClear={onClear} onApply={onApply}>
        <Text>Campo</Text>
      </FilterPanel>
    );

    expect(getByRole('heading', { name: 'Filtros' })).toBeTruthy();
    expect(getByTestId('panel').props['aria-label']).toBe('Filtros');
    expect(getByText('Campo')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Limpar filtros' }));
    await fireEvent.press(getByRole('button', { name: 'Filtrar' }));
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(onApply).toHaveBeenCalledTimes(1);
  });

  test('applyDisabled blocks apply; labels and locale override the texts', async () => {
    const onApply = jest.fn();
    const { getByRole, queryByRole } = await render(
      <FilterPanel locale="en" labels={{ apply: 'Search' }} onApply={onApply} applyDisabled>
        <Text>Campo</Text>
      </FilterPanel>
    );

    expect(getByRole('heading', { name: 'Filters' })).toBeTruthy();
    expect(queryByRole('button', { name: 'Clear filters' })).toBeNull();
    await fireEvent.press(getByRole('button', { name: 'Search' }));
    expect(onApply).not.toHaveBeenCalled();
  });

  test('lays the fields out in as many columns as the panel width fits', async () => {
    const { getByText } = await render(
      <FilterPanel title="Busca" minFieldWidth={100}>
        <Text>A</Text>
        <Text>B</Text>
      </FilterPanel>
    );
    const grid = getByText('A').parent!.parent!;

    await act(async () => {
      fireEvent(grid, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 336, height: 0 } } });
    });
    expect(getByText('A').parent!.props.style).toEqual({ width: 104 });
  });

  test('a field shown conditionally does not remount the fields after it', async () => {
    const mounts = jest.fn();
    function Field() {
      useEffect(() => {
        mounts();
      }, []);
      return <Text>Cidade</Text>;
    }
    function Panel({ showState }: { showState: boolean }) {
      return (
        <FilterPanel title="Busca">
          {showState && <Text>Estado</Text>}
          <Field />
        </FilterPanel>
      );
    }
    const { rerender, getByText } = await render(<Panel showState={false} />);

    await rerender(<Panel showState />);
    expect(getByText('Estado')).toBeTruthy();
    expect(mounts).toHaveBeenCalledTimes(1);
  });
});

describe('FilterPanel accessibility role', () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  test('is a search landmark on web only', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const { getByTestId } = await render(
      <FilterPanel testID="panel">
        <Text>Campo</Text>
      </FilterPanel>
    );

    expect(getByTestId('panel').props.accessibilityRole).toBe('search');
  });

  test('is not announced as a search field on native', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const { getByTestId } = await render(
      <FilterPanel testID="panel">
        <Text>Campo</Text>
      </FilterPanel>
    );

    expect(getByTestId('panel').props.accessibilityRole).toBeUndefined();
    expect(getByTestId('panel').props['aria-label']).toBe('Filtros');
  });
});
