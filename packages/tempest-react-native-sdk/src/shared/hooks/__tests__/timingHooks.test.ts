import { act, cleanup, renderHook } from '@testing-library/react-native';

import { useCountdown } from '../useCountdown';
import { useDebounce } from '../useDebounce';
import { useInterval } from '../useInterval';
import { useThrottle } from '../useThrottle';
import { useTimeout } from '../useTimeout';
import { useTypewriter } from '../useTypewriter';

const EPOCH = new Date('2026-01-01T00:00:00Z').getTime();

async function advance(ms: number): Promise<void> {
  await act(() => {
    jest.advanceTimersByTime(ms);
  });
}


function trackIntervals(): { active: () => number } {
  const live = new Set<unknown>();
  const realSet = globalThis.setInterval;
  const realClear = globalThis.clearInterval;
  jest.spyOn(globalThis, 'setInterval').mockImplementation(((
    handler: () => void,
    ms?: number
  ) => {
    const id = realSet(handler, ms);
    live.add(id);
    return id;
  }) as typeof setInterval);
  jest.spyOn(globalThis, 'clearInterval').mockImplementation(((id: unknown) => {
    live.delete(id);
    realClear(id as Parameters<typeof clearInterval>[0]);
  }) as typeof clearInterval);
  return { active: () => live.size };
}

beforeEach(() => {
  jest.useFakeTimers({ now: EPOCH });
});

afterEach(async () => {
  await cleanup();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('useDebounce', () => {
  it('returns the initial value and updates only after the delay', async () => {
    const { result, rerender } = await renderHook(
      ({ value }: { value: string }) => useDebounce(value, 200),
      { initialProps: { value: 'a' } }
    );
    expect(result.current).toBe('a');
    await rerender({ value: 'b' });
    await advance(199);
    expect(result.current).toBe('a');
    await advance(1);
    expect(result.current).toBe('b');
  });
});

describe('useThrottle', () => {
  it('emits the initial value and holds rapid updates back', async () => {
    const { result, rerender } = await renderHook(
      ({ value }: { value: number }) => useThrottle(value, 100),
      { initialProps: { value: 1 } }
    );
    expect(result.current).toBe(1);
    await rerender({ value: 2 });
    await rerender({ value: 3 });
    expect(result.current).toBe(1);
  });

  it('emits the trailing value after the delay', async () => {
    const { result, rerender } = await renderHook(
      ({ value }: { value: number }) => useThrottle(value, 100),
      { initialProps: { value: 1 } }
    );
    await rerender({ value: 2 });
    await rerender({ value: 5 });
    await advance(150);
    expect(result.current).toBe(5);
  });
});

describe('useInterval', () => {
  it('calls the function on every tick and pauses with null', async () => {
    const fn = jest.fn();
    await renderHook(() => useInterval(fn, 100));
    await advance(350);
    expect(fn).toHaveBeenCalledTimes(3);

    const paused = jest.fn();
    await renderHook(() => useInterval(paused, null));
    await advance(1000);
    expect(paused).not.toHaveBeenCalled();
  });

  it('clears on unmount and uses the latest callback without resetting', async () => {
    const fn = jest.fn();
    const { unmount } = await renderHook(() => useInterval(fn, 100));
    await advance(100);
    await unmount();
    await advance(500);
    expect(fn).toHaveBeenCalledTimes(1);

    let counter = 0;
    const { rerender } = await renderHook(
      ({ value }: { value: number }) => useInterval(() => (counter = value), 100),
      { initialProps: { value: 1 } }
    );
    await advance(50);
    await rerender({ value: 42 });
    await advance(50);
    expect(counter).toBe(42);
  });
});

describe('useTimeout', () => {
  it('fires once after the delay', async () => {
    const fn = jest.fn();
    await renderHook(() => useTimeout(fn, 100));
    await advance(99);
    expect(fn).not.toHaveBeenCalled();
    await advance(1);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('is disabled by null and cleared on unmount', async () => {
    const disabled = jest.fn();
    await renderHook(() => useTimeout(disabled, null));
    await advance(1000);
    expect(disabled).not.toHaveBeenCalled();

    const fn = jest.fn();
    const { unmount } = await renderHook(() => useTimeout(fn, 100));
    await unmount();
    await advance(500);
    expect(fn).not.toHaveBeenCalled();
  });
});

describe('useCountdown', () => {
  it('reports the full duration and decreases with the clock', async () => {
    const { result } = await renderHook(() => useCountdown(5000, EPOCH));
    expect(result.current).toBe(5000);
    await advance(1000);
    expect(result.current).toBe(4000);
    await advance(2000);
    expect(result.current).toBe(2000);
  });

  it('clamps at zero and stops its interval', async () => {
    const intervals = trackIntervals();
    const { result } = await renderHook(() => useCountdown(5000, EPOCH));
    await advance(5000);
    expect(result.current).toBe(0);
    expect(intervals.active()).toBe(0);
  });

  it('starts at zero for an elapsed window without scheduling', async () => {
    const intervals = trackIntervals();
    const { result } = await renderHook(() => useCountdown(1000, EPOCH - 5000));
    expect(result.current).toBe(0);
    expect(intervals.active()).toBe(0);
  });

  it('derives from the clock, so a remount resumes', async () => {
    const first = await renderHook(() => useCountdown(10_000, EPOCH));
    await advance(6000);
    expect(first.result.current).toBe(4000);
    await first.unmount();
    const second = await renderHook(() => useCountdown(10_000, EPOCH));
    expect(second.result.current).toBe(4000);
  });

  it('honours a custom tick and restarts when the window reopens', async () => {
    const custom = await renderHook(() => useCountdown(1000, EPOCH, { tickMs: 100 }));
    await advance(100);
    expect(custom.result.current).toBe(900);
    await custom.unmount();

    const { result, rerender } = await renderHook(
      ({ startedAt }: { startedAt: number }) => useCountdown(3000, startedAt),
      { initialProps: { startedAt: EPOCH + 200 } }
    );
    await advance(2000);
    expect(result.current).toBe(1100);
    await rerender({ startedAt: Date.now() });
    expect(result.current).toBe(3000);
  });

  it('clears its interval on unmount', async () => {
    const intervals = trackIntervals();
    const { unmount } = await renderHook(() => useCountdown(5000, EPOCH));
    expect(intervals.active()).toBe(1);
    await unmount();
    expect(intervals.active()).toBe(0);
  });
});

describe('useTypewriter', () => {
  it('reveals one character per tick, completes, and stops ticking', async () => {
    const intervals = trackIntervals();
    const { result } = await renderHook(() => useTypewriter('ab', 10));
    expect(result.current.displayedText).toBe('');
    expect(result.current.isComplete).toBe(false);
    await advance(10);
    expect(result.current.displayedText).toBe('a');
    await advance(50);
    expect(result.current.displayedText).toBe('ab');
    expect(result.current.isComplete).toBe(true);
    expect(intervals.active()).toBe(0);
  });

  it('skip reveals the rest immediately', async () => {
    const { result } = await renderHook(() => useTypewriter('hello', 10));
    await advance(10);
    expect(result.current.displayedText).toBe('h');
    await act(() => result.current.skip());
    expect(result.current.displayedText).toBe('hello');
    expect(result.current.isComplete).toBe(true);
  });

  it('renders instantly for a zero or negative speed', async () => {
    expect((await renderHook(() => useTypewriter('instant', 0))).result.current.displayedText).toBe(
      'instant'
    );
    const negative = await renderHook(() => useTypewriter('instant', -5));
    expect(negative.result.current.isComplete).toBe(true);
  });

  it('restarts from empty when the text changes', async () => {
    const { result, rerender } = await renderHook(
      ({ text }: { text: string }) => useTypewriter(text, 10),
      { initialProps: { text: 'one' } }
    );
    await advance(50);
    expect(result.current.displayedText).toBe('one');
    await rerender({ text: 'two' });
    expect(result.current.displayedText).toBe('');
    expect(result.current.isComplete).toBe(false);
    await advance(10);
    expect(result.current.displayedText).toBe('t');
  });

  it('treats empty and nullish text as complete without a timer', async () => {
    const intervals = trackIntervals();
    const empty = await renderHook(() => useTypewriter('', 10));
    expect(empty.result.current.isComplete).toBe(true);
    expect(intervals.active()).toBe(0);
    const nullish = await renderHook(() => useTypewriter(null as unknown as string, 10));
    expect(nullish.result.current.displayedText).toBe('');
  });

  it('clears its interval on unmount', async () => {
    const intervals = trackIntervals();
    const { unmount } = await renderHook(() => useTypewriter('abc', 10));
    expect(intervals.active()).toBe(1);
    await unmount();
    expect(intervals.active()).toBe(0);
  });
});
