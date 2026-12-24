import { fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { renderWithTempestProviders } from '../../../../../services/testing';
import { DataList, formatCell } from '../index';

const ITEMS = [
  { id: 'a', name: 'Item A', latencyMs: 4321, ratio: 0.125 },
  { id: 'b', name: 'Item B', latencyMs: 143, ratio: 0.5 },
];

describe('DataList expand and formatCell (#87)', () => {
  it('toggles expanded details uncontrolled by default', async () => {
    await renderWithTempestProviders(
      <DataList
        items={ITEMS}
        keyExtractor={(item) => item.id}
        renderItem={(item) => <Text>{item.name}</Text>}
        renderExpanded={(item) => <Text>{`Detail ${item.id}`}</Text>}
      />,
    );

    const toggle = screen.getByTestId('datalist-expand-a');
    expect(toggle.props.accessibilityState.expanded).toBe(false);
    expect(screen.queryByText('Detail a')).toBeNull();

    await fireEvent.press(toggle);
    expect(screen.getByTestId('datalist-expand-a').props.accessibilityState.expanded).toBe(true);
    expect(screen.getByText('Detail a')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('datalist-expand-a'));
    expect(screen.queryByText('Detail a')).toBeNull();
  });

  it('supports controlled expandedKeys and onExpandedChange', async () => {
    const onExpandedChange = jest.fn();
    await renderWithTempestProviders(
      <DataList
        items={ITEMS}
        keyExtractor={(item) => item.id}
        expandedKeys={['b']}
        onExpandedChange={onExpandedChange}
        renderItem={(item) => <Text>{item.name}</Text>}
        renderExpanded={(item) => <Text>{`Detail ${item.id}`}</Text>}
      />,
    );

    expect(screen.queryByText('Detail a')).toBeNull();
    expect(screen.getByText('Detail b')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('datalist-expand-a'));
    expect(onExpandedChange).toHaveBeenCalledWith(['b', 'a']);

    await fireEvent.press(screen.getByTestId('datalist-expand-b'));
    expect(onExpandedChange).toHaveBeenCalledWith([]);
  });

  it('formats numeric and custom cells with formatCell', () => {
    expect(formatCell(4321, 'duration-ms', 'pt-BR')).toBe('4,32 s');
    expect(formatCell('4321', 'duration-ms', 'en')).toBe('4.32 s');
    expect(formatCell(0.125, 'percent', 'pt-BR')).toBe('12,5%');
    expect(formatCell(0.125, 'percent', 'en')).toBe('12.5%');
    expect(formatCell(null, 'number', 'pt-BR')).toBe('—');
    expect(formatCell(1234, 'number', 'en-US')).toBe('1,234');
    expect(formatCell('not-a-number', 'percent', 'pt-BR')).toBe('—');
    expect(formatCell('ok', (val) => `[${val}]`)).toBe('[ok]');
  });
});
