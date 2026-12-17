import { act, renderHook } from '@testing-library/react-native';
import { useListState } from '../useListState';

describe('useListState', () => {
  it('defaults to empty list', async () => {
    const { result } = await renderHook(() => useListState<number>());
    expect(result.current[0]).toEqual([]);
  });

  it('append / prepend', async () => {
    const { result } = await renderHook(() => useListState<number>([1]));
    await act(() => result.current[1].append(2, 3));
    expect(result.current[0]).toEqual([1, 2, 3]);
    await act(() => result.current[1].prepend(0));
    expect(result.current[0]).toEqual([0, 1, 2, 3]);
  });

  it('insert', async () => {
    const { result } = await renderHook(() => useListState<number>([1, 4]));
    await act(() => result.current[1].insert(1, 2, 3));
    expect(result.current[0]).toEqual([1, 2, 3, 4]);
  });

  it('remove multiple indices', async () => {
    const { result } = await renderHook(() => useListState<number>([1, 2, 3, 4]));
    await act(() => result.current[1].remove(0, 2));
    expect(result.current[0]).toEqual([2, 4]);
  });

  it('reorder', async () => {
    const { result } = await renderHook(() => useListState<string>(['a', 'b', 'c']));
    await act(() => result.current[1].reorder({ from: 0, to: 2 }));
    expect(result.current[0]).toEqual(['b', 'c', 'a']);
  });

  it('setItem / setState / apply / clear', async () => {
    const { result } = await renderHook(() => useListState<number>([1, 2, 3]));
    await act(() => result.current[1].setItem(1, 20));
    expect(result.current[0]).toEqual([1, 20, 3]);
    await act(() => result.current[1].apply((n) => n * 2));
    expect(result.current[0]).toEqual([2, 40, 6]);
    await act(() => result.current[1].setState([9]));
    expect(result.current[0]).toEqual([9]);
    await act(() => result.current[1].clear());
    expect(result.current[0]).toEqual([]);
  });

  it('handlers are stable across renders', async () => {
    const { result, rerender } = await renderHook(() => useListState<number>());
    const first = result.current[1];
    await rerender(undefined);
    expect(result.current[1]).toBe(first);
  });
});
