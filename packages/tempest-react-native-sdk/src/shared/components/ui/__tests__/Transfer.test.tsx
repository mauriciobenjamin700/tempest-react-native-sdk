import { fireEvent, render } from '@testing-library/react-native';
import { useState } from 'react';

import { Transfer } from '../Transfer';
import { type TransferItem } from '../Transfer/transferState';
import { applyMove, filterItems, splitSides } from '../Transfer/transferState';

const items: TransferItem[] = [
  { id: 'sp', label: 'São Paulo' },
  { id: 'rj', label: 'Rio de Janeiro' },
  { id: 'mg', label: 'Minas Gerais', disabled: true },
];

function Harness({ initial = [] as string[], onChange = jest.fn(), searchable = false }) {
  const [value, setValue] = useState<string[]>(initial);
  return (
    <Transfer
      items={items}
      value={value}
      searchable={searchable}
      onChange={(next) => {
        onChange(next);
        setValue(next);
      }}
    />
  );
}

describe('transfer state helpers', () => {
  test('splitSides keeps catalogue order and filterItems folds accents', () => {
    expect(splitSides(items, ['rj']).target.map((i) => i.id)).toEqual(['rj']);
    expect(filterItems(items, 'sao').map((i) => i.id)).toEqual(['sp']);
  });

  test('applyMove ignores disabled rows and keeps catalogue order', () => {
    expect(applyMove({ value: ['rj'], moving: ['mg', 'sp'], to: 'target', items })).toEqual(['sp', 'rj']);
    expect(applyMove({ value: ['sp', 'rj'], moving: ['sp'], to: 'source', items })).toEqual(['rj']);
  });

  test('the accent-folding source spells the combining-marks range with escapes', () => {
    const fs = jest.requireActual<{ readFileSync: (file: string, encoding: 'utf8') => string }>('fs');
    const testPath = expect.getState().testPath ?? '';
    const source = fs.readFileSync(
      testPath.replace(/__tests__\/Transfer\.test\.tsx$/, 'Transfer/transferState.ts'),
      'utf8'
    );

    expect(source).not.toMatch(/[\u0300-\u036f]/);
    expect(filterItems([{ id: 'x', label: 'Ação Ñandú' }], 'acao nandu')).toHaveLength(1);
  });
});

describe('Transfer move buttons', () => {
  test('draw vector arrows instead of Unicode glyphs some Android fonts lack', async () => {
    const { queryByText, getByTestId } = await render(<Harness />);

    for (const glyph of ['⇊', '↓', '↑', '⇈']) {
      expect(queryByText(glyph)).toBeNull();
    }
    for (const direction of ['allToTarget', 'toTarget', 'toSource', 'allToSource']) {
      expect(getByTestId(`transfer-arrow-${direction}`, { includeHiddenElements: true })).toBeTruthy();
    }
  });
});

describe('Transfer', () => {
  test('checking a row and pressing the move button moves it to the target', async () => {
    const onChange = jest.fn();
    const { getByRole, getByText } = await render(<Harness onChange={onChange} />);

    expect(getByRole('button', { name: 'Mover marcados para baixo' }).props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(getByRole('checkbox', { name: 'São Paulo' }));
    expect(getByText('1 de 3 marcados')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Mover marcados para baixo' }));

    expect(onChange).toHaveBeenLastCalledWith(['sp']);
    expect(getByText('1 item movido para selecionados')).toBeTruthy();
    expect(getByRole('checkbox', { name: 'São Paulo' }).props.accessibilityState.checked).toBe(false);
  });

  test('move all skips disabled rows and move all back empties the target', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(<Harness onChange={onChange} />);

    await fireEvent.press(getByRole('button', { name: 'Mover todos para baixo' }));
    expect(onChange).toHaveBeenLastCalledWith(['sp', 'rj']);

    await fireEvent.press(getByRole('button', { name: 'Mover todos para cima' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  test('a long press moves a single row to the other pane', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(<Harness initial={['rj']} onChange={onChange} />);

    await fireEvent(getByRole('checkbox', { name: 'Rio de Janeiro' }), 'longPress');
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  test('the search box filters the pane and move all only moves what is shown', async () => {
    const onChange = jest.fn();
    const { getByLabelText, getByRole, queryByRole } = await render(
      <Harness onChange={onChange} searchable />
    );

    await fireEvent.changeText(getByLabelText('Buscar: Disponíveis'), 'rio');
    expect(queryByRole('checkbox', { name: 'São Paulo' })).toBeNull();
    await fireEvent.press(getByRole('button', { name: 'Mover todos para baixo' }));
    expect(onChange).toHaveBeenLastCalledWith(['rj']);
  });

  test('disabled blocks every move', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(
      <Transfer items={items} value={[]} onChange={onChange} disabled locale="en" />
    );

    await fireEvent.press(getByRole('button', { name: 'Move all down' }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
