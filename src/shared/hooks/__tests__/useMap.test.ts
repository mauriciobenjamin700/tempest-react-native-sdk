import { act, renderHook } from '@testing-library/react-native';
import { useMap } from '@/shared/hooks';

describe('useMap', () => {
  it('starts empty by default', async () => {
    const { result } = await renderHook(() => useMap<string, number>());
    expect(result.current.size).toBe(0);
  });

  it('accepts initial entries', async () => {
    const { result } = await renderHook(() => useMap<string, number>([['a', 1]]));
    expect(result.current.get('a')).toBe(1);
    expect(result.current.has('a')).toBe(true);
    expect(result.current.size).toBe(1);
  });

  it('set / delete / clear re-render reactively', async () => {
    const { result } = await renderHook(() => useMap<string, number>());
    await act(() => result.current.set('a', 1));
    expect(result.current.get('a')).toBe(1);
    expect(result.current.size).toBe(1);

    await act(() => result.current.delete('a'));
    expect(result.current.has('a')).toBe(false);
    expect(result.current.size).toBe(0);

    await act(() => result.current.set('b', 2));
    await act(() => result.current.clear());
    expect(result.current.size).toBe(0);
  });

  it('yields a fresh map reference after mutation', async () => {
    const { result } = await renderHook(() => useMap<string, number>());
    const first = result.current.map;
    await act(() => result.current.set('a', 1));
    expect(result.current.map).not.toBe(first);
  });
});

describe('useMap — identity preservation', () => {
  it('keeps the same Map when removing an absent key', async () => {
    const { result } = await renderHook(() => useMap<string, number>([['a', 1]]));
    const before = result.current.map;
    await act(() => result.current.delete('zzz'));
    expect(result.current.map).toBe(before);
  });

  it('keeps the same Map when clearing an already-empty one', async () => {
    const { result } = await renderHook(() => useMap<string, number>());
    const before = result.current.map;
    await act(() => result.current.clear());
    expect(result.current.map).toBe(before);
  });
});
