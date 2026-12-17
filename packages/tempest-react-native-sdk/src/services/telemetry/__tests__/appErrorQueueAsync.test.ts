import { createMemoryStorage } from '../../../storage/memoryStorage';

import { createAppErrorReporter } from '../appErrorReporter';

jest.mock('expo-network', () => ({
  addNetworkStateListener: () => ({ remove: jest.fn() }),
}));

const ENDPOINT = 'https://api.example.test/api/app-errors';

function settle(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe('createAppErrorReporter with an async storage', () => {
  it('persists the queue across launches through a StorageAdapter', async () => {
    const storage = createMemoryStorage();
    const first = createAppErrorReporter({ endpoint: ENDPOINT, storage, autoFlush: false });
    first.report(new Error('offline'));
    await settle();
    expect(await storage.getItem('tempest:app-errors')).toContain('Error: offline');

    const second = createAppErrorReporter({ endpoint: ENDPOINT, storage, autoFlush: false });
    await settle();
    expect(second.pending().map((entry) => entry.report.message)).toEqual([
      expect.stringContaining('Error: offline'),
    ]);
    first.dispose();
    second.dispose();
  });

  it('merges reports raised before hydration with the persisted ones', async () => {
    const storage = createMemoryStorage();
    const old = new Error('old');
    const first = createAppErrorReporter({ endpoint: ENDPOINT, storage, autoFlush: false });
    first.report(old);
    await settle();

    const second = createAppErrorReporter({ endpoint: ENDPOINT, storage, autoFlush: false });
    second.report(new Error('new'));
    second.report(old);
    await settle();
    const pending = second.pending();
    expect(pending.map((entry) => entry.report.message)).toEqual([
      expect.stringContaining('Error: old'),
      expect.stringContaining('Error: new'),
    ]);
    expect(pending[0].count).toBe(2);
    const persisted = JSON.parse((await storage.getItem('tempest:app-errors')) ?? '[]');
    expect(persisted).toHaveLength(2);
    first.dispose();
    second.dispose();
  });

  it('sends the reports a previous launch left behind once they are read', async () => {
    const storage = createMemoryStorage();
    const first = createAppErrorReporter({ endpoint: ENDPOINT, storage, autoFlush: false });
    first.report(new Error('left behind'));
    await settle();

    const fetchMock = jest.fn(async () => ({ ok: true, status: 201, headers: { get: () => null } }));
    const second = createAppErrorReporter({
      endpoint: ENDPOINT,
      storage,
      fetch: fetchMock as unknown as typeof fetch,
    });
    await settle();
    await settle();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(second.pending()).toEqual([]);
    expect(await storage.getItem('tempest:app-errors')).toBeNull();
    first.dispose();
    second.dispose();
  });
});
