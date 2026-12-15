import { fireEvent, render, within } from '@testing-library/react-native';
import { useState } from 'react';
import type { TestInstance } from 'test-renderer';

import { DatePicker, type DatePickerMode } from '../index';

function accessibleAncestors(node: TestInstance): TestInstance[] {
  const found: TestInstance[] = [];
  let current = node.parent;
  while (current) {
    if (typeof current.type === 'string' && current.props.accessible === true) {
      found.push(current);
    }
    current = current.parent;
  }
  return found;
}

function Harness({ mode, initial = '' }: { mode?: DatePickerMode; initial?: string }) {
  const [value, setValue] = useState(initial);
  return <DatePicker label="Data" value={value} onChange={setValue} mode={mode} />;
}

describe('DatePicker dialog', () => {
  test('every control of the dialog stays a separate accessibility element', async () => {
    const { getByRole, getAllByLabelText } = await render(
      <Harness initial="2026-12-10" />
    );
    await fireEvent.press(getByRole('button', { name: 'Data' }));

    const [dialog] = getAllByLabelText('Data').filter(
      (node) => node.props.role === 'dialog'
    );
    const day = within(dialog).getByRole('button', { name: '24 de dezembro de 2026' });
    const done = within(dialog).getByRole('button', { name: 'Concluir' });

    expect(accessibleAncestors(day)).toEqual([]);
    expect(accessibleAncestors(done)).toEqual([]);
    expect(dialog.props.accessible).not.toBe(true);
    expect(getByRole('button', { name: 'Fechar' })).toBeTruthy();
  });

  test('pressing the backdrop closes the dialog', async () => {
    const { getByRole, queryByRole } = await render(<Harness initial="2026-12-10" />);
    await fireEvent.press(getByRole('button', { name: 'Data' }));
    await fireEvent.press(getByRole('button', { name: 'Fechar' }));
    expect(queryByRole('dialog')).toBeNull();
  });
});
