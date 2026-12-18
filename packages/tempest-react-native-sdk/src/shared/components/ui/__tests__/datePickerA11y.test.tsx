import { fireEvent, render, within } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { DatePicker } from '../DatePicker';
import { TimePicker } from '../TimePicker';

function keyEvent(key: string) {
  const preventDefault = jest.fn();
  return {
    event: {
      nativeEvent: {
        key,
        repeat: false,
        altKey: false,
        ctrlKey: false,
        metaKey: false,
        shiftKey: false,
      },
      preventDefault,
    },
    preventDefault,
  };
}

describe('DatePicker and TimePicker web/native accessibility', () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  test('on web, TimePicker columns use roving tabindex and Arrow/Space navigation', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const onChange = jest.fn();
    const { getByLabelText } = await render(
      <TimePicker value="09:30" onChange={onChange} minuteStep={15} />
    );

    const hours = getByLabelText('Horas');
    const h09 = within(hours).getByRole('radio', { name: '09' });
    const h08 = within(hours).getByRole('radio', { name: '08' });
    expect(h09.props.accessibilityState.checked).toBe(true);
    expect(h08.props.accessibilityState.checked).toBe(false);
    expect(h09.props.tabIndex).toBe(0);
    expect(h08.props.tabIndex).toBe(-1);

    const arrowDown = keyEvent('ArrowDown');
    await fireEvent(h09, 'keyDown', arrowDown.event);
    expect(arrowDown.preventDefault).toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledWith('10:30');
  });

  test('on web, MonthPicker uses roving tabindex and ArrowDown moves focus without selecting', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const onChange = jest.fn();
    const { getByRole } = await render(
      <DatePicker label="Mês" value="2026-03" onChange={onChange} mode="month" />
    );

    await fireEvent.press(getByRole('button', { name: /Mês/ }));

    const mar = getByRole('radio', { name: /mar\. 2026/i });
    const apr = getByRole('radio', { name: /abr\. 2026/i });
    expect(mar.props.accessibilityState.checked).toBe(true);
    expect(mar.props.tabIndex).toBe(0);
    expect(apr.props.tabIndex).toBe(-1);

    await fireEvent(mar, 'keyDown', keyEvent('ArrowRight').event);
    expect(onChange).not.toHaveBeenCalled();
    expect(apr.props.tabIndex).toBe(0);

    await fireEvent(apr, 'keyDown', keyEvent(' ').event);
    expect(onChange).toHaveBeenCalledWith('2026-04');
  });

  test('on web, DatePicker field exposes combined label, aria-haspopup, aria-expanded and aria-describedby', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const { getByRole, getByText, rerender } = await render(
      <DatePicker
        label="Data"
        value="2026-12-10"
        onChange={jest.fn()}
        helperText="Formato DD/MM/AAAA"
      />
    );

    const trigger = getByRole('button', { name: 'Data, 10/12/2026' });
    expect(trigger.props['aria-haspopup']).toBe('dialog');
    expect(trigger.props.accessibilityState.expanded).toBe(false);
    const helper = getByText('Formato DD/MM/AAAA');
    expect(trigger.props['aria-describedby']).toBe(helper.props.nativeID);
    expect(helper.props.nativeID).toBeTruthy();

    await rerender(
      <DatePicker
        label="Data"
        value=""
        onChange={jest.fn()}
        error="Data obrigatória"
      />
    );
    const emptyTrigger = getByRole('button', { name: 'Data, Selecionar' });
    const err = getByText('Data obrigatória');
    expect(emptyTrigger.props['aria-describedby']).toBe(err.props.nativeID);
  });

  test('on native, DatePicker keeps label, accessibilityValue and accessibilityHint with error ?? helperText', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const { getByRole, rerender } = await render(
      <DatePicker
        label="Data"
        value="2026-12-10"
        onChange={jest.fn()}
        helperText="Ajuda"
      />
    );

    const trigger = getByRole('button', { name: 'Data' });
    expect(trigger.props.accessibilityValue).toEqual({ text: '10/12/2026' });
    expect(trigger.props.accessibilityHint).toBe('Ajuda');
    expect(trigger.props['aria-describedby']).toBeUndefined();

    await rerender(
      <DatePicker
        label="Data"
        value="2026-12-10"
        onChange={jest.fn()}
        helperText="Ajuda"
        error="Erro"
      />
    );
    expect(getByRole('button', { name: 'Data' }).props.accessibilityHint).toBe('Erro');
  });
});
