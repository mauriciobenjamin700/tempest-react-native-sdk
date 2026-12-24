import { execFileSync } from 'node:child_process';
import path from 'node:path';

import { clearIntlCache } from '../../../../../services/utils/intl-cache';
import { RELATIVE_RANGE_PRESETS, resolveDateRangePreset } from '../dateRangePresets';

const previousTz = process.env.TZ;
const HOUR = 3_600_000;
const IS_NY_CHILD = process.env.TEMPEST_DST_CHILD === '1';

afterEach(() => {
  if (previousTz === undefined) delete process.env.TZ;
  else process.env.TZ = previousTz;
  clearIntlCache();
});

function at(id: string, now: Date) {
  const range = resolveDateRangePreset(RELATIVE_RANGE_PRESETS, id, now);
  if (!range) throw new Error(`no preset ${id}`);
  return range;
}

describe('RELATIVE_RANGE_PRESETS (#86)', () => {
  it('offers 1h, 24h, 7d and 30d, in that order', () => {
    expect(RELATIVE_RANGE_PRESETS.map((preset) => preset.id)).toEqual(['1h', '24h', '7d', '30d']);
  });

  it('ends every range at the instant passed, as a copy', () => {
    const now = new Date(2026, 5, 10, 14, 30);
    for (const preset of RELATIVE_RANGE_PRESETS) {
      const range = preset.range(now);
      expect(range.end.getTime()).toBe(now.getTime());
      expect(range.end).not.toBe(now);
    }
  });

  it('crosses midnight: the last hour at 00:30 starts on the previous day', () => {
    process.env.TZ = 'America/Sao_Paulo';
    const now = new Date(2026, 5, 10, 0, 30);
    const { start } = at('1h', now);
    expect([start.getDate(), start.getHours(), start.getMinutes()]).toEqual([9, 23, 30]);
    const day = at('24h', now).start;
    expect([day.getDate(), day.getHours(), day.getMinutes()]).toEqual([9, 0, 30]);
  });

  it('crosses a month and a year boundary by calendar days', () => {
    process.env.TZ = 'America/Sao_Paulo';
    const start = at('30d', new Date(2026, 0, 15, 8, 0)).start;
    expect([start.getFullYear(), start.getMonth(), start.getDate(), start.getHours()]).toEqual([
      2025, 11, 16, 8,
    ]);
  });

  it('computes the same instants whatever the time zone for the hour presets', () => {
    const instant = Date.UTC(2026, 5, 10, 3, 0);
    const starts = ['Asia/Kolkata', 'America/Sao_Paulo', 'Pacific/Auckland'].map((zone) => {
      process.env.TZ = zone;
      return at('24h', new Date(instant)).start.getTime();
    });
    expect(new Set(starts)).toEqual(new Set([instant - 24 * HOUR]));
  });

  it('keeps 24h a real duration and 7d at wall-clock time across America/New_York DST', () => {
    if (IS_NY_CHILD) {
      const dayNow = new Date(2026, 2, 8, 12, 0);
      const dayRange = at('24h', dayNow);
      expect(dayRange.end.getTime() - dayRange.start.getTime()).toBe(24 * HOUR);
      expect([dayRange.start.getDate(), dayRange.start.getHours()]).toEqual([7, 11]);

      const weekNow = new Date(2026, 2, 10, 10, 0);
      const weekRange = at('7d', weekNow);
      expect([
        weekRange.start.getDate(),
        weekRange.start.getHours(),
        weekRange.start.getMinutes(),
      ]).toEqual([3, 10, 0]);
      expect(weekRange.end.getTime() - weekRange.start.getTime()).toBe(167 * HOUR);
      return;
    }

    const jestBin = require.resolve('jest/bin/jest');
    const packageRoot = path.resolve(__dirname, '../../../../../..');
    execFileSync(
      process.execPath,
      [
        jestBin,
        '--config',
        path.join(packageRoot, 'jest.config.js'),
        __filename,
        '-t',
        'keeps 24h a real duration and 7d at wall-clock time across America/New_York DST',
        '--runInBand',
      ],
      {
        cwd: packageRoot,
        env: { ...process.env, TZ: 'America/New_York', TEMPEST_DST_CHILD: '1' },
        stdio: 'pipe',
      },
    );
  });
});

describe('resolveDateRangePreset', () => {
  it('recomputes from the instant of the call, so a restored id is never frozen', () => {
    const first = at('1h', new Date(2026, 5, 10, 8, 0));
    const later = at('1h', new Date(2026, 5, 10, 9, 15));
    expect(later.start.getTime() - first.start.getTime()).toBe(75 * 60_000);
  });

  it('defaults now to the current time', () => {
    const before = Date.now();
    const range = resolveDateRangePreset(RELATIVE_RANGE_PRESETS, '1h');
    expect(range?.end.getTime()).toBeGreaterThanOrEqual(before);
    expect(range?.end.getTime()).toBeLessThanOrEqual(Date.now());
  });

  it('returns null for an unknown, empty or missing id instead of throwing', () => {
    expect(resolveDateRangePreset(RELATIVE_RANGE_PRESETS, 'abc')).toBeNull();
    expect(resolveDateRangePreset(RELATIVE_RANGE_PRESETS, '')).toBeNull();
    expect(resolveDateRangePreset(RELATIVE_RANGE_PRESETS, null)).toBeNull();
    expect(resolveDateRangePreset(RELATIVE_RANGE_PRESETS, undefined)).toBeNull();
  });

  it('accepts a custom preset written as a zero-argument function', () => {
    const fixed = { start: new Date(2026, 0, 1), end: new Date(2026, 0, 2) };
    expect(resolveDateRangePreset([{ id: 'q1', label: 'Q1', range: () => fixed }], 'q1')).toBe(
      fixed,
    );
  });
});
