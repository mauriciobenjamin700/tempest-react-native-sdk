import { formatDateValue, parseDateValue, resolveDateRange, resolveEmptySelection } from '../DatePicker/dateValue';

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

  test.each([
    ['2026-02-31', 'date'],
    ['2026-13-01', 'date'],
    ['2026-05-09T24:30', 'datetime-local'],
    ['25:99', 'time'],
  ] as const)('rejects the impossible value %s', (value, mode) => {
    expect(parseDateValue(value, mode)).toBeUndefined();
  });

  test('accepts days whose midnight is skipped by daylight saving time', () => {
    const birthday = parseDateValue('2018-11-04', 'date');

    expect(birthday && formatDateValue(birthday, 'date')).toBe('2018-11-04');
    expect(parseDateValue('2018-11-04T00:30', 'datetime-local')).toBeDefined();
  });

  test('keeps valid bounds and drops both when they are reversed', () => {
    expect(resolveDateRange('2026-01-01', '2026-01-01', 'date')).toEqual({
      start: new Date(2026, 0, 1),
      end: new Date(2026, 0, 1),
    });
    expect(resolveDateRange('2026-01-01', undefined, 'date')).toEqual({ start: new Date(2026, 0, 1) });
    expect(resolveDateRange('2026-02-01', '2026-01-01', 'date')).toEqual({});
    expect(resolveDateRange('22:00', '06:00', 'time')).toEqual({});
  });

  test('shows today for an empty value, kept inside the bounds', () => {
    const now = new Date(2026, 4, 9, 14, 30, 12);
    expect(resolveEmptySelection(now, {}, 'date')).toEqual(new Date(2026, 4, 9));
    expect(resolveEmptySelection(now, {}, 'datetime-local')).toEqual(new Date(2026, 4, 9, 14, 30));
    expect(resolveEmptySelection(now, { start: new Date(2027, 0, 1) }, 'date')).toEqual(new Date(2027, 0, 1));
    expect(resolveEmptySelection(now, { end: new Date(2025, 0, 1) }, 'date')).toEqual(new Date(2025, 0, 1));
  });
});
