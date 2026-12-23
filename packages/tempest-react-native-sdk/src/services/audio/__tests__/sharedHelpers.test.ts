import { formatDuration as mediaFormatDuration } from '../../media';
import { meteringToMeterLevel } from '../../../shared/components/ui/AudioRecorder/recording';
import { formatDuration, meteringToLevel } from '../duration';

describe('duration and metering helpers after the #99 dedup', () => {
  test('/audio and /media export one formatDuration', () => {
    expect(formatDuration).toBe(mediaFormatDuration);
  });

  test.each([
    [7_000, '0:07'],
    [161_000, '2:41'],
    [3_792_000, '1:03:12'],
    [999, '0:00'],
    [-1, '--:--'],
    [Number.NaN, '--:--'],
    [Number.POSITIVE_INFINITY, '--:--'],
  ])('formatDuration(%p) is %p, as both copies returned', (ms, clock) => {
    expect(formatDuration(ms)).toBe(clock);
  });

  test('the two metering scales stay apart on purpose', () => {
    expect(meteringToLevel(-20)).toBeCloseTo(0.1);
    expect(meteringToMeterLevel(-20)).toBeCloseTo(40 / 60);
    expect(meteringToLevel(0)).toBe(1);
    expect(meteringToMeterLevel(0)).toBe(1);
    expect(meteringToMeterLevel(-80)).toBe(0);
    expect(meteringToLevel(undefined)).toBe(0);
    expect(meteringToMeterLevel(undefined)).toBe(0);
  });
});
