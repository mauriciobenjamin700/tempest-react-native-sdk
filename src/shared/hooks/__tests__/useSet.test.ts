import { act, renderHook } from '@testing-library/react-native';
import { useSet } from '@/shared/hooks';

describe('useSet', () => {
  it('starts empty by default', async () => {
    const { result } = await renderHook(() => useSet<number>());
    expect(result.current.size).toBe(0);
  });

  it('accepts initial values', async () => {
    const { result } = await renderHook(() => useSet<number>([1, 2]));
    expect(result.current.has(1)).toBe(true);
    expect(result.current.size).toBe(2);
  });

  it('add / delete / clear reactively', async () => {
    const { result } = await renderHook(() => useSet<number>());
    await act(() => result.current.add(1));
    expect(result.current.has(1)).toBe(true);
    expect(result.current.size).toBe(1);

    await act(() => result.current.delete(1));
    expect(result.current.has(1)).toBe(false);

    await act(() => result.current.add(2));
    await act(() => result.current.clear());
    expect(result.current.size).toBe(0);
  });

  it('toggle adds then removes', async () => {
    const { result } = await renderHook(() => useSet<string>());
    await act(() => result.current.toggle('x'));
    expect(result.current.has('x')).toBe(true);
    await act(() => result.current.toggle('x'));
    expect(result.current.has('x')).toBe(false);
  });

  it('does not re-add an existing value', async () => {
    const { result } = await renderHook(() => useSet<number>([1]));
    await act(() => result.current.add(1));
    expect(result.current.size).toBe(1);
  });
});

describe('useSet — identity preservation', () => {
  it('keeps the same Set when removing a value that is not there', async () => {
    const { result } = await renderHook(() => useSet<string>(['a']));
    const before = result.current.set;
    await act(() => result.current.delete('zzz'));
    expect(result.current.set).toBe(before);
  });

  it('keeps the same Set when clearing an already-empty one', async () => {
    const { result } = await renderHook(() => useSet<string>());
    const before = result.current.set;
    await act(() => result.current.clear());
    expect(result.current.set).toBe(before);
  });
});
