import { fireEvent, render, within } from '@testing-library/react-native';
import { useState } from 'react';
import type { TestInstance } from 'test-renderer';

import { DatePicker, type DatePickerMode } from '../index';
import { getCalendarNames } from '../internal/calendarNames';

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

  test('clearing a datetime-local value also clears the calendar selection', async () => {
    const today = new Date();
    const dayName = getCalendarNames('pt-BR').dayLabel(
      new Date(today.getFullYear(), today.getMonth(), 15)
    );
    const { getByRole, getByText } = await render(<Harness mode="datetime-local" />);
    await fireEvent.press(getByRole('button', { name: 'Data' }));

    await fireEvent.press(getByRole('button', { name: dayName }));
    expect(getByRole('button', { name: dayName }).props.accessibilityState.selected).toBe(
      true
    );

    await fireEvent.press(getByRole('button', { name: 'Limpar' }));

    expect(getByRole('button', { name: dayName }).props.accessibilityState.selected).toBe(
      false
    );
    expect(getByText('Selecionar')).toBeTruthy();
  });
});
