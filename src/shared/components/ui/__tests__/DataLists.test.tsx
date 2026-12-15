import { render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { DataList, VirtualList } from '../index';
import { windowSizeFor } from '../VirtualList/windowSize';

type HostInstance = Awaited<ReturnType<typeof render>>['container'];

/** Nodes carrying `role`; RNTL `*ByRole` skips structural roles on plain views. */
function nodesWithRole(container: HostInstance, role: string): HostInstance[] {
  return container.queryAll((node) => node.props.role === role);
}

type Row = { id: string; name: string };

const rows: Row[] = [
  { id: 'a', name: 'Ana' },
  { id: 'b', name: 'Bruno' },
];

describe('DataList', () => {
  test('renders one listitem per item with renderItem output and index', async () => {
    const renderItem = jest.fn((row: Row, index: number) => `${index + 1}. ${row.name}`);
    const { getByText, container } = await render(
      <DataList items={rows} renderItem={renderItem} keyExtractor={(row) => row.id} />
    );

    expect(nodesWithRole(container, 'listitem')).toHaveLength(2);
    expect(getByText('1. Ana')).toBeTruthy();
    expect(getByText('2. Bruno')).toBeTruthy();
    expect(renderItem).toHaveBeenCalledWith(rows[1], 1);
  });

  test('renders the empty node instead of a list when there are no items', async () => {
    const { getByText, container } = await render(
      <DataList items={[]} renderItem={() => null} empty="Nada por aqui" />
    );

    expect(getByText('Nada por aqui')).toBeTruthy();
    expect(nodesWithRole(container, 'list')).toHaveLength(0);
  });

  test('renders nothing when empty and no empty node is given', async () => {
    const { toJSON } = await render(<DataList items={[]} renderItem={() => null} />);

    expect(toJSON()).toBeNull();
  });
});

describe('VirtualList', () => {
  const many = Array.from({ length: 1000 }, (_, index) => ({ id: `r${index}`, name: `Linha ${index}` }));

  test('mounts only a window of rows, keyed by getKey', async () => {
    const renderItem = jest.fn((row: Row) => <Text>{row.name}</Text>);
    const { getByText, queryByText, getByLabelText } = await render(
      <VirtualList
        items={many}
        itemHeight={40}
        height={400}
        label="Registros"
        getKey={(row) => row.id}
        renderItem={renderItem}
      />
    );

    expect(getByText('Linha 0')).toBeTruthy();
    expect(queryByText('Linha 999')).toBeNull();
    expect(renderItem.mock.calls.length).toBeLessThan(100);
    expect(getByLabelText('Registros')).toBeTruthy();
  });

  test('derives a fixed layout from itemHeight so FlatList never measures', async () => {
    const { getByLabelText } = await render(
      <VirtualList items={many} itemHeight={40} height={400} label="Lista" renderItem={(row) => row.name} />
    );
    const list = getByLabelText('Lista');

    expect(list.props.getItemLayout(many, 10)).toEqual({ length: 40, offset: 400, index: 10 });
  });

  test('windowSizeFor converts overscan rows into viewports', () => {
    expect(windowSizeFor(400, 40, 4)).toBe(3);
    expect(windowSizeFor(400, 40, 0)).toBe(1);
    expect(windowSizeFor(100, 40, 4)).toBe(5);
    expect(windowSizeFor('50%', 40, 4)).toBe(21);
  });
});
