import { act, renderHook } from '@testing-library/react-native';
import { useQueue } from '@/shared/hooks';

describe('useQueue', () => {
  it('starts empty by default', async () => {
    const { result } = await renderHook(() => useQueue<number>());
    expect(result.current.queue).toEqual([]);
    expect(result.current.size).toBe(0);
  });

  it('respects initial values and limit', async () => {
    const { result } = await renderHook(() =>
      useQueue<number>({ initialValues: [1, 2, 3], limit: 2 })
    );
    expect(result.current.queue).toEqual([1, 2]);
    expect(result.current.size).toBe(2);
  });

  it('add appends in FIFO order', async () => {
    const { result } = await renderHook(() => useQueue<number>());
    await act(() => result.current.add(1, 2));
    await act(() => result.current.add(3));
    expect(result.current.queue).toEqual([1, 2, 3]);
  });

  it('holds overflow beyond limit and surfaces it on cleanQueue', async () => {
    const { result } = await renderHook(() => useQueue<number>({ limit: 2 }));
    await act(() => result.current.add(1, 2, 3, 4));
    expect(result.current.queue).toEqual([1, 2]);
    await act(() => result.current.cleanQueue());
    expect(result.current.queue).toEqual([3, 4]);
    await act(() => result.current.cleanQueue());
    expect(result.current.queue).toEqual([]);
  });

  it('update maps the visible queue', async () => {
    const { result } = await renderHook(() => useQueue<number>({ initialValues: [1, 2] }));
    await act(() => result.current.update((state) => state.map((n) => n * 10)));
    expect(result.current.queue).toEqual([10, 20]);
  });
});
