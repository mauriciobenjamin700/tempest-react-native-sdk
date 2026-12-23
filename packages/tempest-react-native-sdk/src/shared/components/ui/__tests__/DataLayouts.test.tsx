import { act, fireEvent, render } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { DescriptionList } from '../DescriptionList';
import { Masonry } from '../Masonry';
import { Timeline } from '../Timeline';
import { columnsFor, distribute } from '../Masonry/layout';

type HostInstance = Awaited<ReturnType<typeof render>>['container'];

/** Nodes carrying `role`; RNTL `*ByRole` skips structural roles on plain views. */
function nodesWithRole(container: HostInstance, role: string): HostInstance[] {
  return container.queryAll((node) => node.props.role === role);
}

function layoutEvent(width: number, height: number) {
  return { nativeEvent: { layout: { x: 0, y: 0, width, height } } };
}

describe('Masonry layout helpers', () => {
  test('columnsFor reads breakpoints as "from this width up", in any key order', () => {
    expect(columnsFor(300, { 1024: 3, 0: 1, 640: 2 })).toBe(1);
    expect(columnsFor(700, { 1024: 3, 0: 1, 640: 2 })).toBe(2);
    expect(columnsFor(1200, { 1024: 3, 0: 1, 640: 2 })).toBe(3);
    expect(columnsFor(100, 0)).toBe(1);
  });

  test('distribute feeds the shortest column first', () => {
    expect(distribute([300, 100, 100, 100], 2)).toEqual([[0], [1, 2, 3]]);
    expect(distribute([1, 1, 1], 3)).toEqual([[0], [1], [2]]);
  });
});

describe('Masonry', () => {
  const cards = ['alto', 'baixo-1', 'baixo-2', 'baixo-3'];

  test('re-deals cards by measured height once the container and cards report layout', async () => {
    const { getByText, getByTestId } = await render(
      <Masonry testID="masonry" items={cards} itemKey={(card) => card} columns={2}>
        {(card) => card}
      </Masonry>
    );
    const columnOf = (label: string) => getByText(label).parent?.parent;

    expect(columnOf('baixo-2')).toBe(columnOf('alto'));

    await act(async () => {
      fireEvent(getByTestId('masonry'), 'layout', layoutEvent(400, 0));
      fireEvent(getByText('alto').parent!, 'layout', layoutEvent(180, 300));
      for (const card of cards.slice(1)) {
        fireEvent(getByText(card).parent!, 'layout', layoutEvent(180, 100));
      }
    });

    expect(columnOf('baixo-1')).toBe(columnOf('baixo-2'));
    expect(columnOf('baixo-3')).toBe(columnOf('baixo-2'));
    expect(columnOf('alto')).not.toBe(columnOf('baixo-2'));
  });

  test('picks the column count from the container width', async () => {
    const { getByTestId } = await render(
      <Masonry testID="masonry" items={cards} columns={{ 0: 1, 640: 2 }}>
        {(card) => <Text>{card}</Text>}
      </Masonry>
    );
    const wrapper = getByTestId('masonry');

    expect(wrapper.children).toHaveLength(1);
    await act(async () => {
      fireEvent(wrapper, 'layout', layoutEvent(700, 0));
    });
    expect(getByTestId('masonry').children).toHaveLength(2);
  });
});

describe('DescriptionList', () => {
  test('renders each term next to its description as list items', async () => {
    const { getByText, container } = await render(
      <DescriptionList
        items={[
          { term: 'CPF', description: '123.456.789-00' },
          { term: 'Plano', description: <Text>Pro</Text> },
        ]}
      />
    );

    expect(nodesWithRole(container, 'listitem')).toHaveLength(2);
    expect(nodesWithRole(container, 'term')).toHaveLength(2);
    expect(getByText('CPF')).toBeTruthy();
    expect(getByText('123.456.789-00')).toBeTruthy();
    expect(getByText('Pro')).toBeTruthy();
  });
});

describe('Timeline', () => {
  const items = [
    { id: '1', title: 'Pedido criado', meta: '10:24' },
    { id: '2', title: 'Aprovado', description: 'Pagamento ok', marker: 'success' as const },
    { id: '3', title: 'Entregue', marker: 'danger' as const, icon: '!' },
  ];

  test('renders title, meta and description with a connector between entries', async () => {
    const { getByText, queryByTestId, container } = await render(<Timeline items={items} />);

    expect(nodesWithRole(container, 'listitem')).toHaveLength(3);
    expect(getByText('Pedido criado')).toBeTruthy();
    expect(getByText('10:24')).toBeTruthy();
    expect(getByText('Pagamento ok')).toBeTruthy();
    expect(getByText('!', { includeHiddenElements: true })).toBeTruthy();
    expect(queryByTestId('timeline-line-1', { includeHiddenElements: true })).toBeTruthy();
    expect(queryByTestId('timeline-line-3', { includeHiddenElements: true })).toBeNull();
  });

  test('colors markers by tone and hides connectors when connector is false', async () => {
    const { getByTestId, queryByTestId } = await render(
      <Timeline items={items} connector={false} />
    );
    const color = (id: string) =>
      StyleSheet.flatten(
        getByTestId(`timeline-marker-${id}`, { includeHiddenElements: true }).props.style
      ).backgroundColor;

    expect(color('1')).toBe(lightTheme.colors.primarySolid);
    expect(color('2')).toBe(lightTheme.colors.successSolid);
    expect(color('3')).toBe(lightTheme.colors.dangerSolid);
    expect(queryByTestId('timeline-line-1', { includeHiddenElements: true })).toBeNull();
  });

  test('renders a meta or description of 0 instead of dropping it as falsy', async () => {
    const { getAllByText } = await render(
      <Timeline items={[{ id: 'z', title: 'Tentativas', meta: 0, description: 0 }]} />
    );

    expect(getAllByText('0')).toHaveLength(2);
  });
});
