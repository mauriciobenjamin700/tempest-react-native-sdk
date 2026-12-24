import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithTempestProviders } from '../../../../../services/testing';
import { DateRangePicker, RELATIVE_RANGE_PRESETS } from '../index';

describe('DateRangePicker presets and time (#86)', () => {
  it('renders localized presets, marks active preset and emits { preset } detail', async () => {
    const onChange = jest.fn();
    await renderWithTempestProviders(
      <DateRangePicker
        value={{ start: null, end: null }}
        onChange={onChange}
        presets={RELATIVE_RANGE_PRESETS}
        preset="24h"
        numberOfMonths={1}
      />,
    );

    expect(screen.getByText('Última hora')).toBeOnTheScreen();
    expect(screen.getByTestId('date-range-preset-24h').props.accessibilityState.selected).toBe(true);

    await fireEvent.press(screen.getByTestId('date-range-preset-7d'));
    expect(onChange).toHaveBeenCalledTimes(1);
    const [range, detail] = onChange.mock.calls[0];
    expect(range.start).toBeInstanceOf(Date);
    expect(range.end).toBeInstanceOf(Date);
    expect(detail).toEqual({ preset: '7d' });
  });

  it('renders localized English preset labels when locale="en"', async () => {
    await renderWithTempestProviders(
      <DateRangePicker
        value={{ start: null, end: null }}
        onChange={jest.fn()}
        presets={RELATIVE_RANGE_PRESETS}
        locale="en"
        numberOfMonths={1}
      />,
    );

    expect(screen.getByText('Last hour')).toBeOnTheScreen();
    expect(screen.getByText('Last 24 hours')).toBeOnTheScreen();
  });

  it('renders start/end time controls when withTime is enabled', async () => {
    await renderWithTempestProviders(
      <DateRangePicker
        value={{ start: new Date(2026, 5, 10, 8, 15), end: new Date(2026, 5, 12, 18, 45) }}
        onChange={jest.fn()}
        withTime
        numberOfMonths={1}
      />,
    );

    expect(screen.getByText('Início')).toBeOnTheScreen();
    expect(screen.getByText('Fim')).toBeOnTheScreen();
  });
});
