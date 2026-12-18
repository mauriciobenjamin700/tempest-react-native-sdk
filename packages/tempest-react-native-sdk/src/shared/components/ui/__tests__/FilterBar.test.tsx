import { fireEvent, render } from '@testing-library/react-native';
import { useState } from 'react';

import { type Filter, type FilterField } from '../FilterBar/filterModel';
import { FilterBar } from '../FilterBar';

const FIELDS: FilterField[] = [
  {
    name: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'paid', label: 'Pago' },
      { value: 'sent', label: 'Enviado' },
    ],
  },
  { name: 'total', label: 'Total', type: 'number' },
  { name: 'ativo', label: 'Ativo', type: 'boolean' },
  { name: 'criado', label: 'Criado em', type: 'date' },
];

function Harness({ onChange, initial = [] }: { onChange: jest.Mock; initial?: Filter[] }) {
  const [value, setValue] = useState<Filter[]>(initial);
  return (
    <FilterBar
      fields={FIELDS}
      value={value}
      onChange={(next) => {
        onChange(next);
        setValue(next);
      }}
    />
  );
}

describe('FilterBar', () => {
  test('builds a select filter through the editor and shows it as a chip', async () => {
    const onChange = jest.fn();
    const { getByRole, getByText, queryByText } = await render(<Harness onChange={onChange} />);

    expect(getByText('Nenhum filtro')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: '+ Adicionar filtro' }));
    expect(getByRole('button', { name: 'Aplicar' }).props.accessibilityState.disabled).toBe(true);

    await fireEvent.press(getByRole('radio', { name: 'Pago' }));
    await fireEvent.press(getByRole('button', { name: 'Aplicar' }));

    expect(onChange).toHaveBeenLastCalledWith([{ field: 'status', operator: 'eq', value: 'paid' }]);
    expect(getByText('Status é Pago')).toBeTruthy();
    expect(queryByText('Aplicar')).toBeNull();
    expect(getByText('1 filtro ativo')).toBeTruthy();
  });

  test('switching field and operator resets the draft; between takes two values', async () => {
    const onChange = jest.fn();
    const { getByRole, getByLabelText } = await render(<Harness onChange={onChange} />);

    await fireEvent.press(getByRole('button', { name: '+ Adicionar filtro' }));
    await fireEvent.press(getByRole('radio', { name: 'Total' }));
    await fireEvent.press(getByRole('radio', { name: 'entre' }));
    await fireEvent.changeText(getByLabelText('De'), '10');
    await fireEvent.changeText(getByLabelText('Até'), '50');
    await fireEvent.press(getByRole('button', { name: 'Aplicar' }));

    expect(onChange).toHaveBeenLastCalledWith([
      { field: 'total', operator: 'between', value: ['10', '50'] },
    ]);
  });

  test('removing a chip and clearing call onChange with the remaining filters', async () => {
    const onChange = jest.fn();
    const initial: Filter[] = [
      { field: 'status', operator: 'eq', value: 'paid' },
      { field: 'ativo', operator: 'eq', value: 'true' },
    ];
    const { getByRole, getByText } = await render(<Harness onChange={onChange} initial={initial} />);

    expect(getByText('2 filtros ativos')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Remover filtro: Status é Pago' }));
    expect(onChange).toHaveBeenLastCalledWith([initial[1]]);

    await fireEvent.press(getByRole('button', { name: 'Limpar filtros' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  test('cancel discards the draft without calling onChange', async () => {
    const onChange = jest.fn();
    const { getByRole, queryByRole } = await render(<Harness onChange={onChange} />);

    await fireEvent.press(getByRole('button', { name: '+ Adicionar filtro' }));
    await fireEvent.press(getByRole('button', { name: 'Cancelar' }));
    expect(queryByRole('button', { name: 'Aplicar' })).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  test('a pt-BR decimal comma becomes a dot; a number that does not parse keeps Apply off', async () => {
    const onChange = jest.fn();
    const { getByRole, getByLabelText } = await render(<Harness onChange={onChange} />);

    await fireEvent.press(getByRole('button', { name: '+ Adicionar filtro' }));
    await fireEvent.press(getByRole('radio', { name: 'Total' }));
    await fireEvent.changeText(getByLabelText('Valor'), '1,5x');
    expect(getByRole('button', { name: 'Aplicar' }).props.accessibilityState.disabled).toBe(true);

    await fireEvent.changeText(getByLabelText('Valor'), '1,5');
    await fireEvent.press(getByRole('button', { name: 'Aplicar' }));
    expect(onChange).toHaveBeenLastCalledWith([{ field: 'total', operator: 'eq', value: '1.5' }]);
  });

  test('a date must be a real yyyy-mm-dd day before Apply turns on', async () => {
    const onChange = jest.fn();
    const { getByRole, getByLabelText } = await render(<Harness onChange={onChange} />);

    await fireEvent.press(getByRole('button', { name: '+ Adicionar filtro' }));
    await fireEvent.press(getByRole('radio', { name: 'Criado em' }));
    await fireEvent.changeText(getByLabelText('Valor'), '2024-02-30');
    expect(getByRole('button', { name: 'Aplicar' }).props.accessibilityState.disabled).toBe(true);
    await fireEvent.changeText(getByLabelText('Valor'), '05/03/2024');
    expect(getByRole('button', { name: 'Aplicar' }).props.accessibilityState.disabled).toBe(true);

    await fireEvent.changeText(getByLabelText('Valor'), '2024-03-05');
    await fireEvent.press(getByRole('button', { name: 'Aplicar' }));
    expect(onChange).toHaveBeenLastCalledWith([
      expect.objectContaining({ field: 'criado', value: '2024-03-05' }),
    ]);
  });
});
