import { render } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { DataList } from '../DataList';
import { VirtualList } from '../VirtualList';
import { windowSizeFor } from '../VirtualList/windowSize';

type HostInstance = Awaited<ReturnType<typeof render>>['container'];

/** Nodes carrying `role`; RNTL `*ByRole` skips structural roles on plain views. */
function nodesWithRole(container: HostInstance, role: string): HostInstance[] {
  return container.queryAll((node) => node.props.role === role);
}

/**
 * The jest `ScrollView` mock never provides `ScrollView.Context`, which the
 * native one does — so this restores it to reproduce the nesting check.
 */
function NativeVerticalScrollView({ children }: { children: ReactNode }) {
  return (
    <ScrollView>
      <ScrollView.Context.Provider value={{ horizontal: false }}>{children}</ScrollView.Context.Provider>
    </ScrollView>
  );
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

  test('scrolls inside a vertical ScrollView: nested scrolling on, no nesting error', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { getByLabelText } = await render(
      <NativeVerticalScrollView>
        <VirtualList items={many} itemHeight={40} height={400} label="Aninhada" renderItem={(row) => row.name} />
      </NativeVerticalScrollView>
    );

    expect(getByLabelText('Aninhada').props.nestedScrollEnabled).toBe(true);
    expect(error.mock.calls.flat().join(' ')).not.toMatch(/should never be nested/);
    error.mockRestore();
  });

  test('keeps the numeric viewport height when style tries to override it', async () => {
    const { getByLabelText } = await render(
      <NativeVerticalScrollView>
        <VirtualList
          items={many}
          itemHeight={40}
          height={400}
          label="Fixa"
          style={{ height: undefined, flexGrow: 1 }}
          renderItem={(row) => row.name}
        />
      </NativeVerticalScrollView>
    );

    expect(StyleSheet.flatten(getByLabelText('Fixa').props.style).height).toBe(400);
  });

  test('keeps the nesting check when the viewport height is not a fixed number', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await render(
      <NativeVerticalScrollView>
        <VirtualList items={many} itemHeight={40} height="auto" label="Solta" renderItem={(row) => row.name} />
      </NativeVerticalScrollView>
    );

    expect(error.mock.calls.flat().join(' ')).toMatch(/should never be nested/);
    error.mockRestore();
  });

  test('windowSizeFor converts overscan rows into viewports', () => {
    expect(windowSizeFor(400, 40, 4)).toBe(3);
    expect(windowSizeFor(400, 40, 0)).toBe(1);
    expect(windowSizeFor(100, 40, 4)).toBe(5);
    expect(windowSizeFor('50%', 40, 4)).toBe(21);
  });
});
