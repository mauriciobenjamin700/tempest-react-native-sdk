import { renderHook, waitFor } from '@testing-library/react-native';
import { usePoll } from '@/shared/hooks';

describe('usePoll', () => {
  it('fetches on mount', async () => {
    const factory = jest.fn().mockResolvedValue(42);
    const { result } = await renderHook(() => usePoll(factory, { interval: 100_000 }));
    await waitFor(() => expect(result.current.data).toBe(42));
    expect(factory).toHaveBeenCalled();
  });

  it('does not fetch when disabled', async () => {
    const factory = jest.fn().mockResolvedValue(1);
    await renderHook(() => usePoll(factory, { interval: 100_000, disabled: true }));
    expect(factory).not.toHaveBeenCalled();
  });

  it('calls onError on rejected factory', async () => {
    const factory = jest.fn().mockRejectedValue(new Error('boom'));
    const onError = jest.fn();
    await renderHook(() => usePoll(factory, { interval: 100_000, onError }));
    await waitFor(() => expect(onError).toHaveBeenCalled());
  });
});

describe('usePoll — custom key, stopWhen and throttling', () => {
  it('stops polling once stopWhen is satisfied', async () => {
    jest.useFakeTimers();
    const factory = jest
      .fn<Promise<{ done: boolean }>, []>()
      .mockResolvedValueOnce({ done: false })
      .mockResolvedValue({ done: true });

    await renderHook(() => usePoll(factory, { interval: 20, stopWhen: (value) => value.done }));
    await jest.advanceTimersByTimeAsync(100);
    const callsAfterStop = factory.mock.calls.length;

    await jest.advanceTimersByTimeAsync(200);
    expect(factory.mock.calls.length).toBe(callsAfterStop);
    jest.useRealTimers();
  });

  it('stops on unmount', async () => {
    jest.useFakeTimers();
    const factory = jest.fn(async () => 1);
    const { unmount } = await renderHook(() => usePoll(factory, { interval: 20 }));
    await jest.advanceTimersByTimeAsync(50);
    const before = factory.mock.calls.length;

    await unmount();
    await jest.advanceTimersByTimeAsync(200);
    expect(factory.mock.calls.length).toBe(before);
    jest.useRealTimers();
  });

  it('clears a pending timer when it becomes disabled', async () => {
    jest.useFakeTimers();
    const factory = jest.fn(async () => 1);
    const { rerender } = await renderHook(
      ({ disabled }: { disabled: boolean }) => usePoll(factory, { interval: 20, disabled }),
      { initialProps: { disabled: false } },
    );
    await jest.advanceTimersByTimeAsync(50);
    const before = factory.mock.calls.length;

    await rerender({ disabled: true });
    await jest.advanceTimersByTimeAsync(200);
    expect(factory.mock.calls.length).toBe(before);
    jest.useRealTimers();
  });
});
