import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useLocalStorage } from '../useLocalStorage';
import { createMemoryStorage } from '../../../storage/memoryStorage';
import { type StorageAdapter } from '../../../storage/types';

async function mount<T>(key: string, fallback: T, storage: StorageAdapter, extra = {}) {
  const hook = await renderHook(() => useLocalStorage(key, fallback, { storage, ...extra }));
  await waitFor(() => expect(hook.result.current[3]).toBe(true));
  return hook;
}

describe('useLocalStorage', () => {
  it('returns the default when nothing is stored, and is hydrated after the read', async () => {
    const storage = createMemoryStorage();
    const { result } = await mount('k', 'fallback', storage);
    expect(result.current[0]).toBe('fallback');
  });

  it('persists a set value, including through an updater', async () => {
    const storage = createMemoryStorage();
    const { result } = await mount('count', 1, storage);
    await act(() => result.current[1](5));
    expect(result.current[0]).toBe(5);
    await act(() => result.current[1]((prev) => prev + 1));
    expect(result.current[0]).toBe(6);
    await waitFor(async () => expect(await storage.getItem('count')).toBe('6'));
  });

  it('hydrates an existing stored value', async () => {
    const storage = createMemoryStorage({ user: JSON.stringify({ name: 'Ana' }) });
    const { result } = await mount('user', { name: '' }, storage);
    expect(result.current[0]).toEqual({ name: 'Ana' });
  });

  it('falls back to the default when the stored value is malformed', async () => {
    const storage = createMemoryStorage({ bad: '{not json' });
    const { result } = await mount('bad', 'fallback', storage);
    expect(result.current[0]).toBe('fallback');
  });

  it('uses custom serialize / deserialize', async () => {
    const storage = createMemoryStorage({ date: '2020-01-02' });
    const { result } = await mount('date', 'none', storage, {
      serialize: (value: string) => `v:${value}`,
      deserialize: (raw: string) => raw.toUpperCase(),
    });
    expect(result.current[0]).toBe('2020-01-02'.toUpperCase());
    await act(() => result.current[1]('x'));
    await waitFor(async () => expect(await storage.getItem('date')).toBe('v:x'));
  });

  it('remove() clears the key and resets to the default', async () => {
    const storage = createMemoryStorage({ k: '"stored"' });
    const { result } = await mount('k', 'fallback', storage);
    expect(result.current[0]).toBe('stored');
    await act(() => result.current[2]());
    expect(result.current[0]).toBe('fallback');
    await waitFor(async () => expect(await storage.getItem('k')).toBeNull());
  });

  it('keeps a value set before hydration over the stored one', async () => {
    let release: (value: string | null) => void = () => undefined;
    const storage: StorageAdapter = {
      ...createMemoryStorage(),
      getItem: () => new Promise((resolve) => (release = resolve)),
      setItem: jest.fn(async () => undefined),
    };
    const { result } = await renderHook(() => useLocalStorage('k', 'a', { storage }));
    expect(result.current[3]).toBe(false);
    await act(() => result.current[1]('mine'));
    await act(async () => release('"stored"'));
    expect(result.current[0]).toBe('mine');
    expect(result.current[3]).toBe(true);
  });

  it('syncs other instances of the same key, and ignores other keys', async () => {
    const storage = createMemoryStorage();
    const first = await mount('shared', 0, storage);
    const second = await mount('shared', 0, storage);
    const other = await mount('other', 0, storage);
    await act(() => first.result.current[1](42));
    expect(second.result.current[0]).toBe(42);
    expect(other.result.current[0]).toBe(0);
    await act(() => second.result.current[2]());
    expect(first.result.current[0]).toBe(0);
  });

  it('survives a storage that throws on read, write and remove', async () => {
    const storage: StorageAdapter = {
      getItem: () => Promise.reject(new Error('read')),
      setItem: () => Promise.reject(new Error('quota')),
      removeItem: () => Promise.reject(new Error('remove')),
    };
    const { result } = await mount('k', 'fallback', storage);
    expect(result.current[0]).toBe('fallback');
    await act(() => result.current[1]('kept'));
    expect(result.current[0]).toBe('kept');
    await act(() => result.current[2]());
    expect(result.current[0]).toBe('fallback');
  });
});
