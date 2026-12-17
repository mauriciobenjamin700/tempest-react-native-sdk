import { act, render, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Text } from 'react-native';

import { QueryClient } from '../client/QueryClient';
import { useQuery } from '../client/useQuery';
import { QueryProvider } from '../QueryProvider';

const wrap = (client: QueryClient) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryProvider client={client}>{children}</QueryProvider>;
  };

function Me({ fetcher, enabled }: { fetcher: () => Promise<string>; enabled?: boolean }) {
  const query = useQuery({ queryKey: ['me'], queryFn: fetcher, enabled });
  return <Text>{`me:${query.data ?? '-'}|${query.status}`}</Text>;
}

describe('useQuery lifecycle', () => {
  test('client.clear() empties a mounted query without refetching it until asked', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 60_000 } } });
    const fetcher = jest.fn().mockResolvedValueOnce('ana').mockResolvedValueOnce('bia');
    const screen = await render(<Me fetcher={fetcher} />, { wrapper: wrap(client) });
    await waitFor(() => expect(screen.getByText('me:ana|success')).toBeTruthy());
    await act(async () => client.clear());
    expect(screen.getByText('me:-|pending')).toBeTruthy();
    expect(fetcher).toHaveBeenCalledTimes(1);
    await act(async () => client.invalidateQueries({ queryKey: ['me'] }));
    await waitFor(() => expect(screen.getByText('me:bia|success')).toBeTruthy());
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  test('a query switched to disabled is not refetched by invalidateQueries', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const fetcher = jest.fn().mockResolvedValueOnce('ana').mockResolvedValue('bia');
    const screen = await render(<Me fetcher={fetcher} />, { wrapper: wrap(client) });
    await waitFor(() => expect(screen.getByText('me:ana|success')).toBeTruthy());
    await screen.rerender(<Me fetcher={fetcher} enabled={false} />);
    await act(async () => client.invalidateQueries({ queryKey: ['me'] }));
    expect(screen.getByText('me:ana|success')).toBeTruthy();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
