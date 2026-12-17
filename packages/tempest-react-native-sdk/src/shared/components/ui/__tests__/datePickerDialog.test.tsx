import { fireEvent, render, within } from '@testing-library/react-native';
import { useState } from 'react';
import { Platform, StyleSheet } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import type { TestInstance } from 'test-renderer';

import { DatePicker, type DatePickerMode } from '../DatePicker';
import { getCalendarNames } from '../internal/calendarNames';

function findAncestor(node: TestInstance, type: string): TestInstance | null {
  let current = node.parent;
  while (current) {
    if (current.type === type) return current;
    current = current.parent;
  }
  return null;
}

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
    const { getByRole, getAllByLabelText, queryByRole } = await render(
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
    expect(queryByRole('button', { name: 'Fechar' })).toBeNull();
  });

  test('pressing the backdrop closes the dialog', async () => {
    const { getByRole, getByTestId, queryByRole } = await render(
      <Harness initial="2026-12-10" />
    );
    await fireEvent.press(getByRole('button', { name: 'Data' }));
    await fireEvent.press(getByTestId('datepicker-backdrop', { includeHiddenElements: true }));
    expect(queryByRole('dialog')).toBeNull();
  });

  test('wraps content in ScrollView keeping actions outside, applies insets and statusBarTranslucent', async () => {
    const { getByRole, getAllByLabelText, queryByRole } = await render(
      <SafeAreaInsetsContext.Provider value={{ top: 20, right: 8, bottom: 16, left: 8 }}>
        <Harness initial="2026-12-10" />
      </SafeAreaInsetsContext.Provider>
    );
    await fireEvent.press(getByRole('button', { name: 'Data' }));

    const [dialog] = getAllByLabelText('Data').filter(
      (node) => node.props.role === 'dialog'
    );
    expect(StyleSheet.flatten(dialog.props.style).flexShrink).toBe(1);

    const modal = findAncestor(dialog, 'Modal');
    expect(modal?.props.statusBarTranslucent).toBe(true);

    const day = within(dialog).getByRole('button', { name: '10 de dezembro de 2026' });
    const scroll = findAncestor(day, 'RCTScrollView');
    expect(scroll).not.toBeNull();
    expect(StyleSheet.flatten(scroll?.props.style)).toMatchObject({
      flexGrow: 0,
      flexShrink: 1,
    });
    expect(within(scroll!).queryByRole('button', { name: 'Concluir' })).toBeNull();
    expect(within(scroll!).queryByRole('button', { name: 'Limpar' })).toBeNull();

    const backdropWrapper = dialog.parent;
    expect(StyleSheet.flatten(backdropWrapper?.props.style)).toMatchObject({
      paddingTop: 36,
      paddingBottom: 32,
      paddingLeft: 24,
      paddingRight: 24,
    });

    await fireEvent(dialog, 'accessibilityEscape');
    expect(queryByRole('dialog')).toBeNull();
  });

  test('on web, Modal has aria-label and inner panel omits nested dialog role', async () => {
    const originalOS = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    try {
      const { getByRole, getByTestId, queryAllByRole } = await render(
        <Harness initial="2026-12-10" />
      );
      await fireEvent.press(getByRole('button', { name: 'Data, 10/12/2026' }));
      const backdrop = getByTestId('datepicker-backdrop', { includeHiddenElements: true });
      const modal = findAncestor(backdrop, 'Modal');
      expect(modal?.props['aria-label']).toBe('Data');
      expect(queryAllByRole('dialog')).toHaveLength(0);
    } finally {
      Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    }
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
