import { formatDateValue, parseDateValue } from '../DatePicker/dateValue';

describe('DatePicker value conversion', () => {
  test('parses each web mode into a local Date', () => {
    expect(parseDateValue('2026-05-09', 'date')).toEqual(new Date(2026, 4, 9));
    expect(parseDateValue('2026-05-09T14:30', 'datetime-local')).toEqual(
      new Date(2026, 4, 9, 14, 30)
    );
    const time = parseDateValue('07:05', 'time');
    expect(time?.getHours()).toBe(7);
    expect(time?.getMinutes()).toBe(5);
  });

  test('returns undefined for empty or malformed values', () => {
    expect(parseDateValue('', 'date')).toBeUndefined();
    expect(parseDateValue(undefined, 'time')).toBeUndefined();
    expect(parseDateValue('09/05/2026', 'date')).toBeUndefined();
    expect(parseDateValue('2026-05-09', 'datetime-local')).toBeUndefined();
  });

  test('formats back into the web string format with zero padding', () => {
    const date = new Date(2026, 0, 3, 8, 4);
    expect(formatDateValue(date, 'date')).toBe('2026-01-03');
    expect(formatDateValue(date, 'time')).toBe('08:04');
    expect(formatDateValue(date, 'datetime-local')).toBe('2026-01-03T08:04');
  });
});
