import { fireEvent, render } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';

import { Calendar } from '../Calendar';
import { DateRangePicker } from '../DateRangePicker';
import { MonthHeader } from '../internal/MonthHeader';

function keyEvent(
  key: string,
  options: {
    repeat?: boolean;
    altKey?: boolean;
    ctrlKey?: boolean;
    metaKey?: boolean;
    shiftKey?: boolean;
  } = {}
) {
  const preventDefault = jest.fn();
  return {
    event: {
      nativeEvent: {
        key,
        repeat: options.repeat ?? false,
        altKey: options.altKey ?? false,
        ctrlKey: options.ctrlKey ?? false,
        metaKey: options.metaKey ?? false,
        shiftKey: options.shiftKey ?? false,
      },
      preventDefault,
    },
    preventDefault,
  };
}

describe('MonthGrid and MonthHeader accessibility', () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    jest.restoreAllMocks();
  });

  test('on web, Enter keyDown does not call onSelect, Space selects once ignoring repeat, and modified arrows are ignored', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const onChange = jest.fn();
    const { getByRole } = await render(
      <Calendar defaultValue={new Date(2026, 11, 10)} onChange={onChange} />
    );

    const day15 = getByRole('gridcell', { name: '15 de dezembro de 2026' });
    const day10 = getByRole('gridcell', { name: '10 de dezembro de 2026' });

    expect(day10.props.accessibilityState.selected).toBe(true);
    expect(day15.props.accessibilityState.selected).toBe(false);

    const enter = keyEvent('Enter');
    await fireEvent(day15, 'keyDown', enter.event);
    expect(onChange).not.toHaveBeenCalled();

    const spaceRepeat = keyEvent(' ', { repeat: true });
    await fireEvent(day15, 'keyDown', spaceRepeat.event);
    expect(spaceRepeat.preventDefault).toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();

    const space = keyEvent(' ');
    await fireEvent(day15, 'keyDown', space.event);
    expect(space.preventDefault).toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 11, 15));

    for (const mod of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey'] as const) {
      const arrow = keyEvent('ArrowRight', { [mod]: true });
      await fireEvent(day15, 'keyDown', arrow.event);
      expect(arrow.preventDefault).not.toHaveBeenCalled();
    }
  });

  test('on native, days use button role and MonthHeader buttons have hitSlop={4}', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const { getByRole } = await render(
      <Calendar defaultValue={new Date(2026, 11, 10)} onChange={jest.fn()} />
    );

    expect(getByRole('button', { name: '10 de dezembro de 2026' })).toBeTruthy();
    expect(getByRole('button', { name: 'Mês anterior' }).props.hitSlop).toBe(4);
    expect(getByRole('button', { name: 'Próximo mês' }).props.hitSlop).toBe(4);
  });

  test('MonthHeader without title renders no heading and hides the spacer', async () => {
    const { queryByRole, toJSON } = await render(
      <MonthHeader
        previousLabel="Mês anterior"
        nextLabel="Próximo mês"
        onPrevious={jest.fn()}
        onNext={jest.fn()}
      />
    );

    expect(queryByRole('heading')).toBeNull();
    const tree = JSON.stringify(toJSON());
    expect(tree).toContain('"aria-hidden":true');
  });

  test('on iOS, changing month announces the new title once and mount does not announce', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const announceSpy = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibility')
      .mockImplementation(() => {});
    announceSpy.mockClear();

    const { getByRole } = await render(
      <Calendar defaultValue={new Date(2026, 11, 10)} />
    );
    expect(announceSpy).not.toHaveBeenCalled();

    await fireEvent.press(getByRole('button', { name: 'Próximo mês' }));
    expect(announceSpy).toHaveBeenCalledTimes(1);
    expect(announceSpy).toHaveBeenCalledWith('Janeiro de 2027');
  });

  test('on iOS, DateRangePicker announces all visible months in one message on change', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const announceSpy = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibility')
      .mockImplementation(() => {});
    announceSpy.mockClear();

    const { getByRole } = await render(
      <DateRangePicker
        value={{ start: null, end: null }}
        onChange={jest.fn()}
        defaultMonth={new Date(2026, 2, 1)}
        numberOfMonths={2}
      />
    );
    expect(announceSpy).not.toHaveBeenCalled();

    await fireEvent.press(getByRole('button', { name: 'Próximo mês' }));
    expect(announceSpy).toHaveBeenCalledTimes(1);
    expect(announceSpy).toHaveBeenCalledWith('Abril de 2026, Maio de 2026');
  });
});
