import { act, renderHook, waitFor } from '@testing-library/react-native';
import { usePoll } from '@/shared/hooks';

describe('usePoll lifecycle', () => {
  it('stop() halts further polling', async () => {
    const factory = jest.fn().mockResolvedValue(1);
    const { result } = await renderHook(() => usePoll(factory, { interval: 5 }));
    await waitFor(() => expect(factory).toHaveBeenCalled());
    await act(() => result.current.stop());
    const calls = factory.mock.calls.length;
    await new Promise((r) => setTimeout(r, 30));
    expect(factory.mock.calls.length).toBe(calls);
  });

  it('stopWhen halts polling when predicate is true', async () => {
    let counter = 0;
    const factory = jest.fn(async () => ++counter);
    await renderHook(() => usePoll(factory, { interval: 5, stopWhen: (n: number) => n >= 2 }));
    await waitFor(() => expect(factory.mock.calls.length).toBeGreaterThanOrEqual(2));
    const last = factory.mock.calls.length;
    await new Promise((r) => setTimeout(r, 30));
    expect(factory.mock.calls.length - last).toBeLessThanOrEqual(1);
  });
});
