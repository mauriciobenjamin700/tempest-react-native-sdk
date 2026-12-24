import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { moveItem } from '../sortableGeometry';
import { useSortable } from '../useSortable';
import { withLocale } from '../../components/ui/__testUtils__/i18n';

const ROW = 40;
const EMPTY_TOP = 500;

async function layoutRow(index: number) {
  await fireEvent(screen.getByTestId(`row-${index}`), 'layout', {
    nativeEvent: { layout: { x: 0, y: index * ROW, width: 200, height: ROW } },
  });
}

async function grab(index: number) {
  await fireEvent(screen.getByTestId(`row-${index}`), 'responderGrant', {
    nativeEvent: { pageX: 100, pageY: 1000 + index * ROW + ROW / 2, locationX: 100, locationY: ROW / 2 },
  });
}

async function moveBy(index: number, dy: number) {
  await fireEvent(screen.getByTestId(`row-${index}`), 'responderMove', {
    nativeEvent: { pageX: 100, pageY: 1000 + index * ROW + ROW / 2 + dy },
  });
}

async function release(index: number) {
  await fireEvent(screen.getByTestId(`row-${index}`), 'responderRelease');
}

async function a11y(index: number, actionName: string) {
  await fireEvent(screen.getByTestId(`row-${index}`), 'accessibilityAction', {
    nativeEvent: { actionName },
  });
}

function List({
  initial = ['Alfa', 'Bravo', 'Charlie'],
  disabled = false,
  onReorder,
}: {
  initial?: string[];
  disabled?: boolean;
  onReorder?: (from: number, to: number) => void;
}) {
  const [items, setItems] = useState(initial);
  const sortable = useSortable({
    itemCount: items.length,
    disabled,
    roleDescription: 'Item reordenável',
    onReorder: ({ from, to }) => {
      onReorder?.(from, to);
      setItems((current) => moveItem(current, from, to));
    },
  });

  return (
    <View>
      <View {...sortable.getListProps()} testID="list">
        {items.map((item, index) => (
          <View key={item} testID={`row-${index}`} {...sortable.getItemProps(index)}>
            <Text>{item}</Text>
          </View>
        ))}
      </View>
      <Text testID="ordem">{items.join(',')}</Text>
      <Text testID="estado">{`${sortable.activeIndex}/${sortable.overIndex}`}</Text>
      <Pressable accessibilityRole="button" onPress={sortable.cancel}>
        <Text>cancelar</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => setItems(items.slice(0, -1))}>
        <Text>remover</Text>
      </Pressable>
    </View>
  );
}

async function renderList(props: Parameters<typeof List>[0] = {}) {
  await render(<List {...props} />);
  for (const index of [0, 1, 2]) await layoutRow(index);
}

describe('moveItem', () => {
  it('moves forward and backward without mutating the input', () => {
    const source = ['a', 'b', 'c'];
    expect(moveItem(source, 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveItem(source, 2, 0)).toEqual(['c', 'a', 'b']);
    expect(source).toEqual(['a', 'b', 'c']);
  });

  it('returns the same array when nothing moves or an index is out of range', () => {
    const source = ['a', 'b'];
    expect(moveItem(source, 1, 1)).toBe(source);
    expect(moveItem(source, -1, 0)).toBe(source);
    expect(moveItem(source, 0, 5)).toBe(source);
  });
});

describe('useSortable — touch', () => {
  it('exposes list and adjustable item semantics', async () => {
    await renderList();
    expect(screen.getByTestId('list').props.accessibilityRole).toBe('list');
    const row = screen.getByTestId('row-0');
    expect(row.props.accessibilityRole).toBe('adjustable');
    expect(row.props.accessibilityHint).toBe('Item reordenável');
  });

  it('reorders on drag and release, once', async () => {
    const onReorder = jest.fn();
    await renderList({ onReorder });
    await grab(0);
    await moveBy(0, ROW * 2);
    expect(onReorder).not.toHaveBeenCalled();
    expect(screen.getByTestId('estado')).toHaveTextContent('0/2');
    await release(0);
    expect(onReorder).toHaveBeenCalledWith(0, 2);
    expect(screen.getByTestId('ordem')).toHaveTextContent('Bravo,Charlie,Alfa');
    expect(screen.getByTestId('estado')).toHaveTextContent('null/null');
  });

  it('measures the item when the touch lands on a child', async () => {
    const onReorder = jest.fn();
    await renderList({ onReorder });
    const pageY = 1000 + ROW - 4;
    await fireEvent(screen.getByTestId('row-0'), 'responderGrant', {
      currentTarget: {
        measure: (
          callback: (x: number, y: number, w: number, h: number, px: number, py: number) => void
        ) => callback(0, 0, 200, ROW, 0, 1000),
      },
      nativeEvent: { pageX: 100, pageY, locationX: 4, locationY: 4 },
    });
    await fireEvent(screen.getByTestId('row-0'), 'responderMove', {
      nativeEvent: { pageX: 100, pageY: pageY + 8 },
    });
    expect(screen.getByTestId('estado')).toHaveTextContent('0/1');
    await release(0);
    expect(onReorder).toHaveBeenCalledWith(0, 1);
  });

  it('keeps the order when released over the origin or outside every row', async () => {
    const onReorder = jest.fn();
    await renderList({ onReorder });
    await grab(1);
    await moveBy(1, 5);
    await release(1);
    await grab(1);
    await moveBy(1, 2000);
    expect(screen.getByTestId('estado')).toHaveTextContent('1/1');
    await release(1);
    expect(onReorder).not.toHaveBeenCalled();
  });

  it('marks the dragged item as selected while held', async () => {
    await renderList();
    await grab(1);
    expect(screen.getByTestId('row-1').props.accessibilityState).toEqual({
      selected: true,
      disabled: false,
    });
    expect(screen.getByTestId('row-0').props.accessibilityState.selected).toBe(false);
  });

  it('aborts when the responder is terminated', async () => {
    const onReorder = jest.fn();
    await renderList({ onReorder });
    await grab(0);
    await moveBy(0, ROW);
    await fireEvent(screen.getByTestId('row-0'), 'responderTerminate');
    await release(0);
    expect(onReorder).not.toHaveBeenCalled();
    expect(screen.getByTestId('estado')).toHaveTextContent('null/null');
  });

  it('ignores interaction while disabled', async () => {
    const onReorder = jest.fn();
    await renderList({ onReorder, disabled: true });
    expect(screen.getByTestId('row-0').props.onStartShouldSetResponder()).toBe(false);
    await grab(0);
    await moveBy(0, ROW);
    await release(0);
    await a11y(0, 'increment');
    expect(onReorder).not.toHaveBeenCalled();
  });
});

describe('useSortable — accessibility actions', () => {
  it('picks up, moves and drops with actions alone', async () => {
    const onReorder = jest.fn();
    await renderList({ onReorder });
    await a11y(0, 'activate');
    await a11y(0, 'increment');
    await a11y(0, 'increment');
    expect(screen.getByTestId('estado')).toHaveTextContent('0/2');
    await a11y(0, 'activate');
    expect(onReorder).toHaveBeenCalledWith(0, 2);
    expect(screen.getByTestId('ordem')).toHaveTextContent('Bravo,Charlie,Alfa');
  });

  it('clamps at both ends and cancels with escape', async () => {
    const onReorder = jest.fn();
    await renderList({ onReorder });
    await a11y(1, 'activate');
    await a11y(1, 'decrement');
    await a11y(1, 'decrement');
    expect(screen.getByTestId('estado')).toHaveTextContent('1/0');
    await a11y(1, 'escape');
    expect(screen.getByTestId('estado')).toHaveTextContent('null/null');
    expect(onReorder).not.toHaveBeenCalled();
  });

  it('moves one step immediately when nothing is picked up', async () => {
    await renderList();
    await a11y(0, 'increment');
    expect(screen.getByTestId('ordem')).toHaveTextContent('Bravo,Alfa,Charlie');
    await a11y(0, 'decrement');
    expect(screen.getByTestId('ordem')).toHaveTextContent('Bravo,Alfa,Charlie');
    await a11y(2, 'increment');
    expect(screen.getByTestId('ordem')).toHaveTextContent('Bravo,Alfa,Charlie');
  });
});

describe('useSortable — lifecycle', () => {
  it('cancels an in-flight drag when the list length changes', async () => {
    const onReorder = jest.fn();
    await renderList({ onReorder });
    await grab(0);
    expect(screen.getByTestId('estado')).toHaveTextContent('0/0');
    await fireEvent.press(screen.getByText('remover'));
    expect(screen.getByTestId('estado')).toHaveTextContent('null/null');
    await release(0);
    expect(onReorder).not.toHaveBeenCalled();
  });

  it('never reports a target past the end after the list shrinks', async () => {
    const onReorder = jest.fn();
    await renderList({ onReorder });
    await fireEvent.press(screen.getByText('remover'));
    await grab(0);
    await moveBy(0, ROW * 2);
    expect(screen.getByTestId('estado')).toHaveTextContent('0/0');
    await release(0);
    expect(onReorder).not.toHaveBeenCalled();
  });

  it('cancels through the returned cancel()', async () => {
    await renderList();
    await grab(0);
    await fireEvent.press(screen.getByText('cancelar'));
    expect(screen.getByTestId('estado')).toHaveTextContent('null/null');
  });

  it('uses the latest onReorder without restarting the drag', async () => {
    const first = jest.fn();
    const second = jest.fn();
    function Swapper() {
      const [handler, setHandler] = useState(() => first);
      const sortable = useSortable({ itemCount: 3, onReorder: () => handler() });
      return (
        <View>
          {[0, 1, 2].map((index) => (
            <View key={index} testID={`row-${index}`} {...sortable.getItemProps(index)} />
          ))}
          <Pressable onPress={() => setHandler(() => second)}>
            <Text>trocar</Text>
          </Pressable>
        </View>
      );
    }
    await render(<Swapper />);
    for (const index of [0, 1, 2]) await layoutRow(index);
    await grab(0);
    await fireEvent.press(screen.getByText('trocar'));
    await moveBy(0, ROW);
    await release(0);
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
  });
});

describe('useSortable — groups', () => {
  it("drops into an empty group's area when no row is under the touch", async () => {
    const onReorder = jest.fn();
    function Board() {
      const sortable = useSortable({ itemCount: 1, onReorder });
      return (
        <View>
          <View testID="row-0" {...sortable.getItemProps(0, 'todo')} />
          <View testID="empty" {...sortable.getEmptyGroupProps('done')} />
        </View>
      );
    }
    await render(<Board />);
    await layoutRow(0);
    await fireEvent(screen.getByTestId('empty'), 'layout', {
      nativeEvent: { layout: { x: 0, y: EMPTY_TOP, width: 200, height: ROW } },
    });
    await grab(0);
    await moveBy(0, EMPTY_TOP);
    await release(0);
    expect(onReorder).toHaveBeenCalledWith({ from: 0, to: 0, fromGroup: 'todo', toGroup: 'done' });
  });

  it('ignores moves before any frame was measured', async () => {
    const onReorder = jest.fn();
    function Bare() {
      const sortable = useSortable({ itemCount: 2, onReorder });
      return (
        <View>
          <View testID="row-0" {...sortable.getItemProps(0)} />
          <View testID="row-1" {...sortable.getItemProps(1)} />
        </View>
      );
    }
    await render(<Bare />);
    await grab(0);
    await moveBy(0, ROW);
    await release(0);
    expect(onReorder).not.toHaveBeenCalled();
  });

  it('forgets the frames of rows and empty areas that unmounted', async () => {
    const onReorder = jest.fn();
    function Board() {
      const [groups, setGroups] = useState<Record<string, string[]>>({ A: ['a0', 'a1', 'a2'], B: [] });
      const sortable = useSortable({
        itemCount: groups.A.length + groups.B.length,
        onReorder: (target) => {
          onReorder(target);
          setGroups((current) => {
            const next = { A: [...current.A], B: [...current.B] };
            const [moved] = next[target.fromGroup as 'A' | 'B'].splice(target.from, 1);
            next[target.toGroup as 'A' | 'B'].splice(target.to, 0, moved);
            return next;
          });
        },
      });
      return (
        <View>
          {(['A', 'B'] as const).map((group) =>
            groups[group].length === 0 ? (
              <View key={`empty-${group}`} testID={`empty-${group}`} {...sortable.getEmptyGroupProps(group)} />
            ) : (
              groups[group].map((item, index) => (
                <View key={item} testID={`${group}-${index}`} {...sortable.getItemProps(index, group)} />
              ))
            )
          )}
        </View>
      );
    }
    const layout = (testID: string, x: number, y: number) =>
      fireEvent(screen.getByTestId(testID), 'layout', { nativeEvent: { layout: { x, y, width: 200, height: ROW } } });
    const drag = async (testID: string, fromY: number, toX: number, toY: number) => {
      await fireEvent(screen.getByTestId(testID), 'responderGrant', {
        nativeEvent: { pageX: 100, pageY: fromY + ROW / 2, locationX: 100, locationY: ROW / 2 },
      });
      await fireEvent(screen.getByTestId(testID), 'responderMove', {
        nativeEvent: { pageX: toX, pageY: toY + ROW / 2 },
      });
      await fireEvent(screen.getByTestId(testID), 'responderRelease');
    };
    await render(<Board />);
    for (const index of [0, 1, 2]) await layout(`A-${index}`, 0, index * ROW);
    await layout('empty-B', 300, 0);

    await drag('A-2', 2 * ROW, 400, 0);
    expect(onReorder).toHaveBeenLastCalledWith({ from: 2, to: 0, fromGroup: 'A', toGroup: 'B' });
    await layout('B-0', 300, 0);

    onReorder.mockClear();
    await drag('A-0', 0, 100, 2 * ROW);
    expect(onReorder).not.toHaveBeenCalled();
  });
});

describe('useSortable i18n', () => {
  function Hint({ locale, roleDescription }: { locale?: string; roleDescription?: string }) {
    const sortable = useSortable({ itemCount: 1, onReorder: () => undefined, locale, roleDescription });
    return <View testID="item" {...sortable.getItemProps(0)} />;
  }
  const hint = () => screen.getByTestId('item').props.accessibilityHint;

  it('stays English with no provider and no locale, as in the web SDK', async () => {
    await render(<Hint />);
    expect(hint()).toBe('Sortable item');
  });

  it('follows the provider, the catalog, the locale option and the explicit hint', async () => {
    await render(withLocale('pt-BR', <Hint />));
    expect(hint()).toBe('Item reordenável');
    await render(withLocale('es', <Hint />, { es: { 'tempest.sortable.roleDescription': 'Elemento ordenable' } }));
    expect(hint()).toBe('Elemento ordenable');
    await render(withLocale('pt-BR', <Hint locale="en" />));
    expect(hint()).toBe('Sortable item');
    await render(withLocale('en', <Hint roleDescription="Arraste" />));
    expect(hint()).toBe('Arraste');
  });
});
