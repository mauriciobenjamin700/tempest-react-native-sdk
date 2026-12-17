import { act, renderHook } from '@testing-library/react-native';
import { usePoll } from '@/shared/hooks';

/**
 * Advances the fake clock inside `act`, flushing the polling promises.
 *
 * @param ms Milliseconds to advance.
 */
async function advance(ms: number): Promise<void> {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

describe('usePoll lifecycle', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('stop() halts further polling', async () => {
    const factory = jest.fn().mockResolvedValue(1);
    const { result } = await renderHook(() => usePoll(factory, { interval: 5 }));
    await advance(5);
    expect(factory).toHaveBeenCalledTimes(2);
    await act(() => result.current.stop());
    await advance(30);
    expect(factory).toHaveBeenCalledTimes(2);
  });

  it('stopWhen halts polling when predicate is true', async () => {
    let counter = 0;
    const factory = jest.fn(async () => ++counter);
    await renderHook(() => usePoll(factory, { interval: 5, stopWhen: (n: number) => n >= 2 }));
    await advance(5);
    expect(factory).toHaveBeenCalledTimes(2);
    await advance(30);
    expect(factory).toHaveBeenCalledTimes(2);
  });
});
