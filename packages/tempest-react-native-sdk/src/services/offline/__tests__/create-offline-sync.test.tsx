import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createOfflineSync } from '../create-offline-sync';
import { StorageFullError } from '../storage-full-error';
import { type OutboxEntry } from '../types';
import { useOfflineSync, useSyncStatus } from '../../../shared/hooks/useOfflineSync';
import { createMemoryStorage } from '../../../storage/memoryStorage';
import { type StorageAdapter } from '../../../storage/types';

type NetworkListener = (state: { isConnected?: boolean; isInternetReachable?: boolean }) => void;
const mockNetwork: { listeners: NetworkListener[] } = { listeners: [] };

jest.mock('expo-network', () => ({
  getNetworkStateAsync: jest.fn(async () => ({ isConnected: true, isInternetReachable: true })),
  addNetworkStateListener: jest.fn((listener: NetworkListener) => {
    mockNetwork.listeners.push(listener);
    return { remove: jest.fn() };
  }),
}));

type Note = { title: string; done?: boolean };

beforeEach(() => {
  mockNetwork.listeners = [];
});

describe('createOfflineSync', () => {
  it('reports persisted from the storage adapter', () => {
    const deliver = jest.fn();
    const memory = createOfflineSync({ databaseName: 'm', storage: createMemoryStorage(), deliver, isOnline: () => false });
    expect(memory.getState().persisted).toBe(false);
    const custom: StorageAdapter = {
      getItem: async () => null,
      setItem: async () => undefined,
      removeItem: async () => undefined,
    };
    const durable = createOfflineSync({ databaseName: 'd', storage: custom, deliver, isOnline: () => false });
    expect(durable.getState().persisted).toBe(true);
  });

  it('persists the outbox and delivers it in FIFO order', async () => {
    const storage = createMemoryStorage();
    const first = createOfflineSync<Note>({ databaseName: 'notes', storage, deliver: jest.fn(), isOnline: () => false });
    await first.enqueue('create', 'n1', { title: 'a' });
    await first.enqueue('delete', 'n2');
    expect(first.getState().pending).toBe(2);

    const delivered: string[] = [];
    const second = createOfflineSync<Note>({
      databaseName: 'notes',
      storage,
      isOnline: () => true,
      deliver: async (entry) => {
        delivered.push(`${entry.op}:${entry.recordId}`);
      },
    });
    expect(await second.pendingCount()).toBe(2);
    const summary = await second.flush('boot');
    expect(delivered).toEqual(['create:n1', 'delete:n2']);
    expect(summary).toMatchObject({ trigger: 'boot', succeeded: 2, failed: 0, skipped: false });
    expect(second.getState()).toMatchObject({ phase: 'idle', pending: 0 });
    expect(await storage.getItem('notes:outbox')).toBe('[]');
  });

  it('keeps the stored outbox when reading it fails and retries the read', async () => {
    const storage = createMemoryStorage();
    const stored: OutboxEntry<Note>[] = [
      { id: 'e1', op: 'create', recordId: 'n1', enqueuedAt: 1, attempts: 0, payload: { title: 'a' } },
    ];
    await storage.setItem('notes:outbox', JSON.stringify(stored));
    const flaky: StorageAdapter = {
      ...storage,
      getItem: jest
        .fn<Promise<string | null>, [string]>()
        .mockRejectedValueOnce(new Error('disk busy'))
        .mockImplementation((key: string) => storage.getItem(key)),
      removeItem: jest.fn((key: string) => storage.removeItem(key)),
    };
    const sync = createOfflineSync<Note>({ databaseName: 'notes', storage: flaky, deliver: jest.fn(), isOnline: () => false });
    await waitFor(() => expect(sync.getState()).toMatchObject({ phase: 'error', lastError: 'disk busy' }));
    expect(flaky.removeItem).not.toHaveBeenCalledWith('notes:outbox');
    expect(await sync.pendingCount()).toBe(1);
    await sync.enqueue('delete', 'n2');
    expect(JSON.parse((await storage.getItem('notes:outbox')) ?? '[]')).toHaveLength(2);
  });

  it('retries a failed read once for concurrent callers and keeps both writes', async () => {
    const storage = createMemoryStorage();
    const flaky: StorageAdapter = {
      ...storage,
      getItem: jest
        .fn<Promise<string | null>, [string]>()
        .mockRejectedValueOnce(new Error('disk busy'))
        .mockImplementation((key: string) => storage.getItem(key)),
    };
    const sync = createOfflineSync<Note>({ databaseName: 'notes', storage: flaky, deliver: jest.fn(), isOnline: () => false });
    await waitFor(() => expect(sync.getState().phase).toBe('error'));
    await Promise.all([sync.enqueue('create', 'a', { title: 'a' }), sync.enqueue('create', 'b', { title: 'b' })]);
    expect(await sync.pendingCount()).toBe(2);
    expect(JSON.parse((await storage.getItem('notes:outbox')) ?? '[]')).toHaveLength(2);
    const outboxReads = (flaky.getItem as jest.Mock).mock.calls.filter(([key]) => key === 'notes:outbox');
    expect(outboxReads).toHaveLength(2);
  });

  it('clearOutbox wins over a save that was already queued', async () => {
    const storage = createMemoryStorage();
    let releaseWrite: () => void = () => undefined;
    const slow: StorageAdapter = {
      ...storage,
      setItem: jest.fn(async (key: string, value: string) => {
        await new Promise<void>((resolve) => (releaseWrite = resolve));
        await storage.setItem(key, value);
      }),
    };
    const sync = createOfflineSync<Note>({ databaseName: 'notes', storage: slow, deliver: jest.fn(), isOnline: () => false });
    const pending = sync.enqueue('create', 'n1', { title: 'a' });
    await waitFor(() => expect(slow.setItem).toHaveBeenCalled());
    const clearing = sync.clearOutbox();
    await Promise.resolve();
    releaseWrite();
    await pending;
    await clearing;
    expect(await storage.getItem('notes:outbox')).toBeNull();
  });

  it('discards an outbox that does not parse', async () => {
    const storage = createMemoryStorage();
    await storage.setItem('notes:outbox', '{broken');
    const sync = createOfflineSync<Note>({ databaseName: 'notes', storage, deliver: jest.fn(), isOnline: () => false });
    expect(await sync.pendingCount()).toBe(0);
    expect(await storage.getItem('notes:outbox')).toBeNull();
  });

  it('defers later entries of a failing record without blocking other records', async () => {
    const onEntryFailed = jest.fn();
    const sync = createOfflineSync<Note>({
      databaseName: 'notes',
      storage: createMemoryStorage(),
      isOnline: () => true,
      onEntryFailed,
      deliver: async (entry) => {
        if (entry.recordId === 'bad') throw new Error('500');
      },
    });
    await sync.enqueue('create', 'bad', { title: 'x' });
    await sync.enqueue('update', 'bad', { title: 'y' });
    await sync.enqueue('create', 'good', { title: 'z' });
    const summary = await sync.flush();
    expect(summary).toMatchObject({ succeeded: 1, failed: 1, deferred: 1, lastError: '500' });
    const pending = await sync.listPending();
    expect(pending.map((entry: OutboxEntry<Note>) => entry.recordId)).toEqual(['bad', 'bad']);
    expect(pending[0]).toMatchObject({ attempts: 1, lastError: '500' });
    expect(sync.getState().phase).toBe('error');
    expect(onEntryFailed).toHaveBeenCalledTimes(1);
  });

  it('coalesces updates of a record into one delivery', async () => {
    const deliver = jest.fn(async () => undefined);
    const sync = createOfflineSync<Note>({
      databaseName: 'notes',
      storage: createMemoryStorage(),
      isOnline: () => true,
      coalesce: (folded, next) => ({ ...folded, ...next }),
      deliver,
    });
    await sync.enqueue('create', 'n1', { title: 'a' });
    await sync.enqueue('update', 'n1', { title: 'b' });
    await sync.enqueue('update', 'n1', { title: 'b', done: true });
    const summary = await sync.flush();
    expect(deliver).toHaveBeenCalledTimes(1);
    expect(deliver).toHaveBeenCalledWith(expect.objectContaining({ op: 'create', payload: { title: 'b', done: true } }));
    expect(summary).toMatchObject({ succeeded: 1, coalesced: 2 });
  });

  it('skips while offline and pulls pages into the watermark', async () => {
    let online = false;
    const applied: number[] = [];
    const pullPage = jest
      .fn()
      .mockResolvedValueOnce({ items: [1, 2], nextCursor: 'c2', serverTime: null })
      .mockResolvedValueOnce({ items: [3], nextCursor: null, serverTime: 'T1' })
      .mockResolvedValue({ items: [], nextCursor: null, serverTime: null });
    const storage = createMemoryStorage();
    const sync = createOfflineSync<Note, number>({
      databaseName: 'notes',
      storage,
      isOnline: () => online,
      deliver: jest.fn(),
      pullPage,
      applyRemote: async (item) => {
        applied.push(item);
      },
    });
    expect((await sync.flush()).skipped).toBe(true);
    expect(sync.getState().phase).toBe('offline');
    online = true;
    await sync.flush();
    expect(applied).toEqual([1, 2, 3]);
    expect(pullPage).toHaveBeenNthCalledWith(2, null, 'c2');
    await sync.flush();
    expect(pullPage).toHaveBeenLastCalledWith('T1', null);
    expect(await storage.getItem('notes:watermark')).toBe('T1');
  });

  it('rejects with StorageFullError when the disk is full and keeps the outbox unchanged', async () => {
    const full: StorageAdapter = {
      ...createMemoryStorage(),
      setItem: async () => {
        throw new Error('database or disk is full (code 13 SQLITE_FULL)');
      },
    };
    const sync = createOfflineSync<Note>({ databaseName: 'n', storage: full, deliver: jest.fn(), isOnline: () => true });
    await expect(sync.enqueue('create', 'n1', { title: 'a' })).rejects.toBeInstanceOf(StorageFullError);
    expect(await sync.pendingCount()).toBe(0);
  });

  it('defaults connectivity to expo-network', async () => {
    const sync = createOfflineSync<Note>({ databaseName: 'n', storage: createMemoryStorage(), deliver: jest.fn() });
    await waitFor(() => expect(mockNetwork.listeners.length).toBeGreaterThan(0));
    mockNetwork.listeners.forEach((listener) => listener({ isConnected: false }));
    expect((await sync.flush()).skipped).toBe(true);
    sync.dispose();
  });
});

describe('useOfflineSync / useSyncStatus', () => {
  it('reflects pending entries and flushes when connectivity returns', async () => {
    const deliver = jest.fn(async () => undefined);
    const sync = createOfflineSync<Note>({
      databaseName: 'hook',
      storage: createMemoryStorage(),
      isOnline: () => true,
      deliver,
    });
    const { result } = await renderHook(() => ({ sync: useOfflineSync(sync), status: useSyncStatus(sync) }));
    await act(async () => {
      await result.current.sync.enqueue('create', 'n1', { title: 'a' });
    });
    expect(result.current.sync.pending).toBe(1);
    expect(result.current.status.tone).toBe('pending');

    await act(async () => {
      mockNetwork.listeners.forEach((listener) => listener({ isConnected: false }));
      mockNetwork.listeners.forEach((listener) => listener({ isConnected: true, isInternetReachable: true }));
    });
    await waitFor(() => expect(deliver).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.status.tone).toBe('idle'));
  });
});
