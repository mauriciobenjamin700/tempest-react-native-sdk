import { fireEvent, render } from '@testing-library/react-native';
import { ScrollView } from 'react-native';

import { DataListsDemo } from '../components/demos/DataListsDemo';
import { FiltersDemo } from '../components/demos/FiltersDemo';
import { TreeTransferDemo } from '../components/demos/TreeTransferDemo';

describe('Data list demos', () => {
  test('DataListsDemo renders every list primitive', async () => {
    const { getByText, getByLabelText } = await render(
      <DataListsDemo />
    );

    expect(getByText('Pedido #1042 · R$ 120,00')).toBeTruthy();
    expect(getByLabelText('Eventos')).toBeTruthy();
    expect(getByText('Evento 1')).toBeTruthy();
    expect(getByText('Ada Lovelace')).toBeTruthy();
    expect(getByText('Pagamento aprovado')).toBeTruthy();
  });

  test('DataListsDemo nests its VirtualList in a vertical ScrollView without the nesting error', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { getByLabelText } = await render(
      <ScrollView>
        <ScrollView.Context.Provider value={{ horizontal: false }}>
          <DataListsDemo />
        </ScrollView.Context.Provider>
      </ScrollView>
    );

    expect(getByLabelText('Eventos').props.nestedScrollEnabled).toBe(true);
    expect(error.mock.calls.flat().join(' ')).not.toMatch(/should never be nested/);
    error.mockRestore();
  });

  test('TreeTransferDemo selects tree nodes and moves roles', async () => {
    const { getByRole, getByText } = await render(
      <TreeTransferDemo />
    );

    await fireEvent.press(getByRole('treeitem', { name: 'Ler pedidos' }));
    expect(getByText('Selecionado: vendas.ler')).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: 'Mover todos para baixo' }));
    expect(getByText('0 de 0 marcados')).toBeTruthy();
    expect(getByText('0 de 9 marcados')).toBeTruthy();
  });

  test('FiltersDemo narrows the order list with FilterBar and FilterPanel', async () => {
    const { getByRole, getByText, getByLabelText } = await render(
      <FiltersDemo />
    );

    expect(getByText('4 de 4 pedidos')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: '+ Adicionar filtro' }));
    await fireEvent.press(getByRole('radio', { name: 'Pago' }));
    await fireEvent.press(getByRole('button', { name: 'Aplicar' }));
    expect(getByText('2 de 4 pedidos')).toBeTruthy();

    await fireEvent.changeText(getByLabelText('Total mínimo'), '100');
    await fireEvent.press(getByRole('button', { name: 'Filtrar' }));
    expect(getByText('1 de 4 pedidos')).toBeTruthy();
  });
});
