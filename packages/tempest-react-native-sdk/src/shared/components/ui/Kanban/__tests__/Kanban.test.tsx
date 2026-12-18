import { act, fireEvent, render } from '@testing-library/react-native';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { Kanban } from '../index';
import {
  applyKanbanMove,
  type KanbanColumn,
  type KanbanColumnLayout,
  kanbanDropTarget,
  nearestOpenColumn,
} from '../model';

type PanConfig = {
  onActivate: (event: { x: number; y: number }) => void;
  onUpdate: (event: { translationX: number; translationY: number }) => void;
  onDeactivate: (event: { canceled: boolean }) => void;
};

const pans: Record<string, PanConfig> = {};
let lastConfig: PanConfig | null = null;

jest.mock('react-native-gesture-handler', () => ({
  usePanGesture: (config: PanConfig) => {
    lastConfig = config;
    return config;
  },
  GestureDetector: ({ children, gesture }: { children: { props: { testID: string } }; gesture: PanConfig }) => {
    pans[children.props.testID] = gesture;
    return children;
  },
}));

const BOARD: KanbanColumn[] = [
  { id: 'todo', title: 'A fazer', cards: [{ id: '1', content: 'Login' }, { id: '2', content: 'Cadastro' }] },
  { id: 'doing', title: 'Fazendo', cards: [] },
  { id: 'done', title: 'Feito', cards: [{ id: '3', content: 'Deploy' }], locked: true },
];

function Controlled({ onMove }: { onMove: jest.Mock }) {
  const [columns, setColumns] = useState(BOARD);
  return (
    <Kanban
      columns={columns}
      onMove={(move) => {
        onMove(move);
        setColumns((current) => applyKanbanMove(current, move));
      }}
    />
  );
}

const layout = (x: number, y: number, width: number, height: number) => ({ nativeEvent: { layout: { x, y, width, height } } });

describe('Kanban', () => {
  test('offers only the moves that make sense, skipping locked columns', async () => {
    const { getByTestId } = await render(<Kanban columns={BOARD} onMove={jest.fn()} />);
    const first = getByTestId('kanban-card-1').props.accessibilityActions.map((a: { name: string }) => a.name);
    expect(first).toEqual(['down', 'next']);
    const done = getByTestId('kanban-card-3').props.accessibilityActions.map((a: { name: string }) => a.name);
    expect(done).toEqual(['previous']);
  });

  test('accessibility actions move cards, including into an empty column', async () => {
    const onMove = jest.fn();
    const { getByTestId, getByText, queryByText } = await render(<Controlled onMove={onMove} />);
    expect(getByText('Nenhum card')).toBeTruthy();
    await fireEvent(getByTestId('kanban-card-1'), 'accessibilityAction', { nativeEvent: { actionName: 'down' } });
    expect(onMove).toHaveBeenLastCalledWith({ cardId: '1', fromColumn: 'todo', toColumn: 'todo', toIndex: 1 });
    await fireEvent(getByTestId('kanban-card-2'), 'accessibilityAction', { nativeEvent: { actionName: 'next' } });
    expect(onMove).toHaveBeenLastCalledWith({ cardId: '2', fromColumn: 'todo', toColumn: 'doing', toIndex: 0 });
    expect(queryByText('Nenhum card')).toBeNull();
  });

  test('a long-press drag reports the column and index under the pointer', async () => {
    const onMove = jest.fn();
    const { getByTestId } = await render(<Kanban columns={BOARD} onMove={onMove} />);
    await fireEvent(getByTestId('kanban-column-todo'), 'layout', layout(0, 0, 272, 400));
    await fireEvent(getByTestId('kanban-column-doing'), 'layout', layout(284, 0, 272, 400));
    await fireEvent(getByTestId('kanban-card-1'), 'layout', layout(0, 0, 256, 40));
    await fireEvent(getByTestId('kanban-card-2'), 'layout', layout(0, 50, 256, 40));

    const pan = pans['kanban-card-1'];
    await act(async () => pan.onActivate({ x: 10, y: 10 }));
    await act(async () => pans['kanban-card-1'].onUpdate({ translationX: 300, translationY: 5 }));
    await act(async () => pans['kanban-card-1'].onDeactivate({ canceled: false }));
    expect(onMove).toHaveBeenCalledWith({ cardId: '1', fromColumn: 'todo', toColumn: 'doing', toIndex: 0 });
    expect(lastConfig).not.toBeNull();

    await act(async () => pans['kanban-card-1'].onActivate({ x: 10, y: 10 }));
    await act(async () => pans['kanban-card-1'].onUpdate({ translationX: 0, translationY: 70 }));
    await act(async () => pans['kanban-card-1'].onDeactivate({ canceled: false }));
    expect(onMove).toHaveBeenLastCalledWith({ cardId: '1', fromColumn: 'todo', toColumn: 'todo', toIndex: 1 });
  });

  test('pointer updates inside the same column do not re-render the board', async () => {
    const renderCard = jest.fn((card: { content: unknown }) => card.content as string);
    const { getByTestId } = await render(<Kanban columns={BOARD} onMove={jest.fn()} renderCard={renderCard} />);
    await fireEvent(getByTestId('kanban-column-todo'), 'layout', layout(0, 0, 272, 400));
    await fireEvent(getByTestId('kanban-column-doing'), 'layout', layout(284, 0, 272, 400));
    await fireEvent(getByTestId('kanban-card-1'), 'layout', layout(0, 0, 256, 40));
    await act(async () => pans['kanban-card-1'].onActivate({ x: 10, y: 10 }));
    const calls = renderCard.mock.calls.length;
    await act(async () => pans['kanban-card-1'].onUpdate({ translationX: 4, translationY: 6 }));
    await act(async () => pans['kanban-card-1'].onUpdate({ translationX: 8, translationY: 12 }));
    expect(renderCard).toHaveBeenCalledTimes(calls);
    expect(StyleSheet.flatten(getByTestId('kanban-card-1').props.style).transform).toEqual([{ translateX: 8 }, { translateY: 12 }]);
    await act(async () => pans['kanban-card-1'].onUpdate({ translationX: 300, translationY: 12 }));
    expect(renderCard.mock.calls.length).toBeGreaterThan(calls);
  });

  test('the source column is lifted above its siblings while a card is dragged', async () => {
    const { getByTestId } = await render(<Kanban columns={BOARD} onMove={jest.fn()} />);
    const zIndexOf = (id: string) => StyleSheet.flatten(getByTestId(`kanban-column-${id}`).props.style).zIndex;
    expect(zIndexOf('todo')).toBeUndefined();
    await act(async () => pans['kanban-card-1'].onActivate({ x: 0, y: 0 }));
    expect(zIndexOf('todo')).toBeGreaterThan(0);
    expect(zIndexOf('doing')).toBeUndefined();
    await act(async () => pans['kanban-card-1'].onDeactivate({ canceled: true }));
    expect(zIndexOf('todo')).toBeUndefined();
  });

  test('a cancelled drag or one dropped in place reports nothing', async () => {
    const onMove = jest.fn();
    await render(<Kanban columns={BOARD} onMove={onMove} />);
    await act(async () => pans['kanban-card-2'].onActivate({ x: 0, y: 0 }));
    await act(async () => pans['kanban-card-2'].onDeactivate({ canceled: true }));
    expect(onMove).not.toHaveBeenCalled();
  });

  test('disabled removes the actions', async () => {
    const { getByTestId } = await render(<Kanban columns={BOARD} onMove={jest.fn()} disabled />);
    expect(getByTestId('kanban-card-1').props.accessibilityActions).toEqual([]);
  });
});

describe('Kanban model', () => {
  test('applyKanbanMove reorders and moves across columns', () => {
    const down = applyKanbanMove(BOARD, { cardId: '1', fromColumn: 'todo', toColumn: 'todo', toIndex: 1 });
    expect(down[0].cards.map((c) => c.id)).toEqual(['2', '1']);
    const across = applyKanbanMove(BOARD, { cardId: '2', fromColumn: 'todo', toColumn: 'doing', toIndex: 0 });
    expect(across[1].cards.map((c) => c.id)).toEqual(['2']);
    expect(applyKanbanMove(BOARD, { cardId: 'x', fromColumn: 'todo', toColumn: 'doing', toIndex: 0 })).toBe(BOARD);
  });

  test('kanbanDropTarget counts cards above the pointer and refuses locked columns', () => {
    const layouts: KanbanColumnLayout[] = [
      { x: 0, width: 100, cardMids: { '1': 20, '2': 70 } },
      { x: 110, width: 100, cardMids: {} },
      { x: 220, width: 100, cardMids: { '3': 20 } },
    ];
    expect(kanbanDropTarget(BOARD, layouts, { x: 50, y: 90 }, '1')).toEqual({ columnIndex: 0, toIndex: 1 });
    expect(kanbanDropTarget(BOARD, layouts, { x: 50, y: 5 }, '2')).toEqual({ columnIndex: 0, toIndex: 0 });
    expect(kanbanDropTarget(BOARD, layouts, { x: 250, y: 5 }, '1')).toBeNull();
    expect(kanbanDropTarget(BOARD, layouts, { x: 999, y: 5 }, '1')).toBeNull();
  });

  test('nearestOpenColumn skips locked columns', () => {
    expect(nearestOpenColumn(BOARD, 1, 1)).toBe(-1);
    expect(nearestOpenColumn(BOARD, 2, -1)).toBe(1);
  });
});

describe('Kanban styles', () => {
  test('raises the dragged column with zIndex only, without an Android elevation shadow', () => {
    const { lightTheme } = jest.requireActual<typeof import('../../../../../styles/theme')>('../../../../../styles/theme');
    const { createStyles } = jest.requireActual<typeof import('../styles.module')>('../styles.module');
    const source = createStyles(lightTheme).columnDragSource;
    expect(source.zIndex).toBe(10);
    expect(source).not.toHaveProperty('elevation');
  });
});
