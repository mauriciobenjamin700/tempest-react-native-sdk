import { createJsonStorage, type StorageCodec } from '../jsonStorage';
import { createMemoryStorage } from '../../../storage/memoryStorage';
import { type StorageAdapter } from '../../../storage/types';

describe('createJsonStorage', () => {
  test('round-trips JSON, returns the fallback for missing or broken keys', async () => {
    const backend = createMemoryStorage({ broken: '{nope' });
    const store = createJsonStorage(undefined, backend);
    expect(await store.get('missing', 7)).toBe(7);
    expect(await store.get('broken', 'fb')).toBe('fb');
    await store.set('draft', { title: 'Sem título' });
    expect(await backend.getItem('draft')).toBe('{"title":"Sem título"}');
    expect(await store.get('draft', null)).toEqual({ title: 'Sem título' });
    await store.setRaw('theme', 'dark');
    expect(await store.getRaw('theme')).toBe('dark');
    await store.remove('theme');
    expect(await store.getRaw('theme')).toBeNull();
  });

  test('uses the codec and falls back to JSON when it throws', async () => {
    const backend = createMemoryStorage();
    const codec: StorageCodec = {
      serialize: (value) => {
        if (value === 'boom') throw new Error('x');
        return `v1:${JSON.stringify(value)}`;
      },
      deserialize: (raw) => JSON.parse(raw.slice(3)),
    };
    const store = createJsonStorage(codec, backend);
    await store.set('a', [1]);
    expect(await backend.getItem('a')).toBe('v1:[1]');
    expect(await store.get('a', [])).toEqual([1]);
    await store.set('b', 'boom');
    expect(await backend.getItem('b')).toBe('"boom"');
  });

  test('swallows backend failures', async () => {
    const failing: StorageAdapter = {
      getItem: async () => {
        throw new Error('io');
      },
      setItem: async () => {
        throw new Error('io');
      },
      removeItem: async () => {
        throw new Error('io');
      },
    };
    const store = createJsonStorage(undefined, failing);
    expect(await store.get('k', 'fb')).toBe('fb');
    await expect(store.set('k', 1)).resolves.toBeUndefined();
    await expect(store.remove('k')).resolves.toBeUndefined();
  });
});
