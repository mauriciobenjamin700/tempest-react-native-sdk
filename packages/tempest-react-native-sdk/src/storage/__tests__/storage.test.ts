import { createMemoryStorage } from '../memoryStorage';
import { createStorageKey } from '../keys';
import { type StorageAdapter } from '../types';

describe('storage layer', () => {
  test('createStorageKey persists and reads typed values', async () => {
    const adapter = createMemoryStorage();
    const profileKey = createStorageKey<{ displayName: string; email?: string }>(
      '@test/profile',
      { displayName: 'Fallback' },
      adapter
    );

    expect(await profileKey.get()).toEqual({ displayName: 'Fallback' });

    await profileKey.set({ displayName: 'Ana', email: 'ana@example.com' });
    expect(await profileKey.get()).toEqual({
      displayName: 'Ana',
      email: 'ana@example.com',
    });

    await profileKey.remove();
    expect(await profileKey.get()).toEqual({ displayName: 'Fallback' });
  });

  test('createStorageKey returns fallback on corrupted JSON without throwing', async () => {
    const adapter = createMemoryStorage();
    await adapter.setItem('@test/corrupted', '{invalid-json');

    const fallback = { displayName: 'Default User' };
    const key = createStorageKey('@test/corrupted', fallback, adapter);

    await expect(key.get()).resolves.toEqual(fallback);
  });

  test('createStorageKey returns fallback when adapter.getItem rejects', async () => {
    const failingAdapter: StorageAdapter = {
      async getItem() {
        throw new Error('disk full');
      },
      async setItem() {},
      async removeItem() {},
    };

    const fallback = { enabled: false };
    const key = createStorageKey('@test/failing', fallback, failingAdapter);

    await expect(key.get()).resolves.toEqual(fallback);
  });

  test('createMemoryStorage supports initialEntries and clear', async () => {
    const adapter = createMemoryStorage({ a: '"one"', b: '"two"' });

    expect(await adapter.getItem('a')).toBe('"one"');
    expect(await adapter.getItem('missing')).toBeNull();

    await adapter.clear?.();
    expect(await adapter.getItem('a')).toBeNull();
    expect(await adapter.getItem('b')).toBeNull();
  });
});
