import { fireEvent, render } from '@testing-library/react-native';

import { type TreeNode } from '../TreeView/flatten';
import { TreeView } from '../TreeView';

const nodes: TreeNode[] = [
  {
    id: 'vendas',
    label: 'Vendas',
    children: [
      { id: 'vendas.ler', label: 'Ler' },
      { id: 'vendas.editar', label: 'Editar', disabled: true },
    ],
  },
  { id: 'config', label: 'Configurações', children: [] },
];

function keyDown(key: string) {
  return { nativeEvent: { key }, preventDefault: jest.fn() };
}

describe('TreeView', () => {
  test('pressing a branch selects and expands it, revealing its children', async () => {
    const onSelect = jest.fn();
    const onExpandedChange = jest.fn();
    const { getByRole, queryByText, getByText } = await render(
      <TreeView nodes={nodes} label="Permissões" onSelect={onSelect} onExpandedChange={onExpandedChange} />
    );

    expect(queryByText('Ler')).toBeNull();
    await fireEvent.press(getByRole('treeitem', { name: 'Vendas' }));

    expect(onSelect).toHaveBeenCalledWith(nodes[0]);
    expect(onExpandedChange).toHaveBeenCalledWith(['vendas']);
    expect(getByText('Ler')).toBeTruthy();
    const row = getByRole('treeitem', { name: 'Vendas' });
    expect(row.props.accessibilityState).toMatchObject({ selected: true, expanded: true });
    expect(row.props['aria-level']).toBe(1);
    expect(getByRole('treeitem', { name: 'Ler' }).props['aria-level']).toBe(2);
  });

  test('toggleOnSelect=false selects a branch without expanding it', async () => {
    const { getByRole, queryByText } = await render(
      <TreeView nodes={nodes} toggleOnSelect={false} />
    );

    await fireEvent.press(getByRole('treeitem', { name: 'Vendas' }));
    expect(queryByText('Ler')).toBeNull();
  });

  test('the chevron toggles without selecting', async () => {
    const onSelect = jest.fn();
    const { getByTestId, getByText } = await render(
      <TreeView nodes={nodes} onSelect={onSelect} />
    );

    await fireEvent.press(getByTestId('tree-chevron-vendas', { includeHiddenElements: true }));
    expect(getByText('Ler')).toBeTruthy();
    expect(onSelect).not.toHaveBeenCalled();
  });

  test('disabled nodes cannot be selected', async () => {
    const onSelect = jest.fn();
    const { getByRole } = await render(
      <TreeView nodes={nodes} defaultExpandedIds={['vendas']} onSelect={onSelect} />
    );

    await fireEvent.press(getByRole('treeitem', { name: 'Editar' }));
    expect(onSelect).not.toHaveBeenCalled();
  });

  test('controlled expansion only changes through the parent', async () => {
    const onExpandedChange = jest.fn();
    const { getByRole, queryByText } = await render(
      <TreeView nodes={nodes} expandedIds={[]} onExpandedChange={onExpandedChange} />
    );

    await fireEvent.press(getByRole('treeitem', { name: 'Vendas' }));
    expect(onExpandedChange).toHaveBeenCalledWith(['vendas']);
    expect(queryByText('Ler')).toBeNull();
  });

  test('expand/collapse accessibility actions toggle the branch', async () => {
    const { getByRole, queryByText } = await render(<TreeView nodes={nodes} />);
    const row = getByRole('treeitem', { name: 'Vendas' });

    expect(row.props.accessibilityActions).toEqual([{ name: 'expand', label: 'Expandir' }]);
    await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'expand' } });
    expect(queryByText('Ler')).toBeTruthy();
    expect(getByRole('treeitem', { name: 'Vendas' }).props.accessibilityActions).toEqual([
      { name: 'collapse', label: 'Recolher' },
    ]);
  });

  test('strings translate the expand/collapse action labels', async () => {
    const { getByRole } = await render(
      <TreeView nodes={nodes} strings={{ expand: 'Expand', collapse: 'Collapse' }} />
    );
    const row = getByRole('treeitem', { name: 'Vendas' });
    expect(row.props.accessibilityActions).toEqual([{ name: 'expand', label: 'Expand' }]);
    await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'expand' } });
    expect(getByRole('treeitem', { name: 'Vendas' }).props.accessibilityActions).toEqual([
      { name: 'collapse', label: 'Collapse' },
    ]);
  });

  test('keyboard map: arrows expand, collapse and move focus; Enter selects', async () => {
    const onSelect = jest.fn();
    const { getByRole, queryByText } = await render(
      <TreeView nodes={nodes} onSelect={onSelect} />
    );

    expect(getByRole('treeitem', { name: 'Vendas' }).props.tabIndex).toBe(0);
    expect(getByRole('treeitem', { name: 'Configurações' }).props.tabIndex).toBe(-1);

    await fireEvent(getByRole('treeitem', { name: 'Vendas' }), 'keyDown', keyDown('ArrowRight'));
    expect(queryByText('Ler')).toBeTruthy();

    await fireEvent(getByRole('treeitem', { name: 'Vendas' }), 'keyDown', keyDown('ArrowDown'));
    expect(getByRole('treeitem', { name: 'Ler' }).props.tabIndex).toBe(0);

    await fireEvent(getByRole('treeitem', { name: 'Ler' }), 'keyDown', keyDown('ArrowDown'));
    expect(getByRole('treeitem', { name: 'Configurações' }).props.tabIndex).toBe(0);

    await fireEvent(getByRole('treeitem', { name: 'Configurações' }), 'keyDown', keyDown('Enter'));
    expect(onSelect).toHaveBeenCalledWith(nodes[1]);

    await fireEvent(getByRole('treeitem', { name: 'Ler' }), 'keyDown', keyDown('ArrowLeft'));
    expect(getByRole('treeitem', { name: 'Vendas' }).props.tabIndex).toBe(0);

    await fireEvent(getByRole('treeitem', { name: 'Vendas' }), 'keyDown', keyDown('ArrowLeft'));
    expect(queryByText('Ler')).toBeNull();
  });
});
