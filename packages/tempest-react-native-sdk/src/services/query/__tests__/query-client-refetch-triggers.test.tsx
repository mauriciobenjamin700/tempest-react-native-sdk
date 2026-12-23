import { act, render, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

import { focusManager, onlineManager } from '../client/managers';
import { QueryClient } from '../client/QueryClient';
import { useQuery } from '../client/useQuery';
import { createQueryClient } from '../createQueryClient';
import { QueryProvider } from '../QueryProvider';

const flush = async (): Promise<void> => {
  for (let i = 0; i < 5; i += 1) await Promise.resolve();
};

beforeEach(() => {
  focusManager.setEventListener(() => undefined);
  onlineManager.setEventListener(() => undefined);
  focusManager.setFocused(true);
  onlineManager.setOnline(true);
});

async function observed(
  client: QueryClient,
  options: Record<string, unknown> = {},
  enabled = true
): Promise<jest.Mock> {
  const queryFn = jest.fn(async () => 'data');
  client.subscribe(['todos'], () => undefined, enabled);
  await client.fetchQuery({ queryKey: ['todos'], queryFn, ...options });
  queryFn.mockClear();
  return queryFn;
}

function returnToApp(): void {
  focusManager.setFocused(false);
  focusManager.setFocused(true);
}

function reconnect(): void {
  onlineManager.setOnline(false);
  onlineManager.setOnline(true);
}

describe('refetchOnAppFocus', () => {
  it('refetches active stale queries when the app comes back to the foreground', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { refetchOnAppFocus: true } } });
    client.mount();
    const queryFn = await observed(client);

    returnToApp();
    await flush();

    expect(queryFn).toHaveBeenCalledTimes(1);
    client.unmount();
  });

  it('skips fresh data unless set to "always", and skips disabled or unobserved queries', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { refetchOnAppFocus: true, staleTime: 60_000 } } });
    client.mount();
    const fresh = await observed(client);
    returnToApp();
    await flush();
    expect(fresh).not.toHaveBeenCalled();

    const always = await observed(client, { refetchOnAppFocus: 'always' });
    returnToApp();
    await flush();
    expect(always).toHaveBeenCalledTimes(1);

    const other = new QueryClient({ defaultOptions: { queries: { refetchOnAppFocus: true } } });
    other.mount();
    const disabled = await observed(other, {}, false);
    returnToApp();
    await flush();
    expect(disabled).not.toHaveBeenCalled();
    client.unmount();
    other.unmount();
  });

  it('is off by default in createQueryClient, can be enabled per query, and honors refetchOnWindowFocus', async () => {
    const client = createQueryClient({ queries: { staleTime: 0 } });
    client.mount();
    const off = await observed(client);
    returnToApp();
    await flush();
    expect(off).not.toHaveBeenCalled();

    const perQuery = await observed(client, { refetchOnAppFocus: true });
    returnToApp();
    await flush();
    expect(perQuery).toHaveBeenCalledTimes(1);

    const webName = await observed(client, { refetchOnWindowFocus: true });
    returnToApp();
    await flush();
    expect(webName).toHaveBeenCalledTimes(1);
    client.unmount();
  });

  it('stops listening after unmount', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { refetchOnAppFocus: true } } });
    client.mount();
    const queryFn = await observed(client);
    client.unmount();

    returnToApp();
    await flush();

    expect(queryFn).not.toHaveBeenCalled();
  });
});

describe('refetchOnReconnect', () => {
  it('refetches active stale queries when the network comes back', async () => {
    const client = createQueryClient({ queries: { refetchOnReconnect: true, staleTime: 0 } });
    client.mount();
    const queryFn = await observed(client);

    reconnect();
    await flush();

    expect(queryFn).toHaveBeenCalledTimes(1);
    client.unmount();
  });

  it('can be enabled per query and does nothing when off', async () => {
    const client = createQueryClient({ queries: { staleTime: 0 } });
    client.mount();
    const off = await observed(client);
    reconnect();
    await flush();
    expect(off).not.toHaveBeenCalled();

    const perQuery = await observed(client, { refetchOnReconnect: true });
    reconnect();
    await flush();
    expect(perQuery).toHaveBeenCalledTimes(1);
    client.unmount();
  });

  it('does not refetch on focus while offline', async () => {
    const client = createQueryClient({ queries: { refetchOnAppFocus: true, staleTime: 0 } });
    client.mount();
    const queryFn = await observed(client);
    onlineManager.setOnline(false);

    returnToApp();
    await flush();

    expect(queryFn).not.toHaveBeenCalled();
    client.unmount();
  });
});

describe('QueryProvider', () => {
  it('mounts its client, so a mounted useQuery refetches on focus', async () => {
    const queryFn = jest.fn(async () => 'data');
    function Todos() {
      const { data } = useQuery({ queryKey: ['todos'], queryFn, refetchOnAppFocus: true, staleTime: 0 });
      return <Text>{data ?? 'loading'}</Text>;
    }
    const screen = await render(
      <QueryProvider>
        <Todos />
      </QueryProvider>
    );
    await waitFor(() => expect(screen.getByText('data')).toBeTruthy());
    queryFn.mockClear();

    await act(async () => {
      returnToApp();
      await flush();
    });

    expect(queryFn).toHaveBeenCalledTimes(1);
    await act(async () => screen.unmount());
  });
});
