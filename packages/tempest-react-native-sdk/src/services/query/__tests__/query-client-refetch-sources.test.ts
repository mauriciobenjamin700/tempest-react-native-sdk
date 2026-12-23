import { AppState, type AppStateStatus } from 'react-native';

import { createQueryClient } from '../createQueryClient';

type NetworkListener = (state: { isConnected: boolean }) => void;

const mockNetwork = {
  listeners: [] as NetworkListener[],
  addNetworkStateListener: jest.fn((listener: NetworkListener) => {
    mockNetwork.listeners.push(listener);
    return { remove: jest.fn() };
  }),
  getNetworkStateAsync: jest.fn(async () => ({ isConnected: true })),
};

jest.mock('expo-network', () => mockNetwork);

const flush = async (): Promise<void> => {
  for (let i = 0; i < 5; i += 1) await Promise.resolve();
};

describe('default refetch sources', () => {
  let appStateListener: ((status: AppStateStatus) => void) | undefined;

  beforeEach(() => {
    mockNetwork.listeners = [];
    mockNetwork.addNetworkStateListener.mockClear();
    appStateListener = undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      appStateListener = listener as (status: AppStateStatus) => void;
      return { remove: jest.fn() } as unknown as ReturnType<typeof AppState.addEventListener>;
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it('refetches on AppState "active" after "background"', async () => {
    const configured = createQueryClient({ queries: { refetchOnAppFocus: true, staleTime: 0 } });
    configured.mount();
    const queryFn = jest.fn(async () => 'data');
    configured.subscribe(['k'], () => undefined);
    await configured.fetchQuery({ queryKey: ['k'], queryFn });
    queryFn.mockClear();

    appStateListener?.('background');
    appStateListener?.('active');
    await flush();

    expect(queryFn).toHaveBeenCalledTimes(1);
    configured.unmount();
  });

  it('loads expo-network only once a query asks for refetchOnReconnect, and refetches when it reconnects', async () => {
    const client = createQueryClient({ queries: { staleTime: 0 } });
    client.mount();
    const queryFn = jest.fn(async () => 'data');
    client.subscribe(['k'], () => undefined);
    await client.fetchQuery({ queryKey: ['k'], queryFn });
    expect(mockNetwork.addNetworkStateListener).not.toHaveBeenCalled();

    await client.fetchQuery({ queryKey: ['k'], queryFn, refetchOnReconnect: true });
    expect(mockNetwork.addNetworkStateListener).toHaveBeenCalledTimes(1);
    queryFn.mockClear();

    mockNetwork.listeners.forEach((listener) => listener({ isConnected: false }));
    mockNetwork.listeners.forEach((listener) => listener({ isConnected: true }));
    await flush();

    expect(queryFn).toHaveBeenCalledTimes(1);
    client.unmount();
  });
});
