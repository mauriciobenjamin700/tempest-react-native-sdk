import { act, render, renderHook, waitFor } from '@testing-library/react-native';
import { StrictMode, useState } from 'react';
import type { ReactElement } from 'react';
import { Text } from 'react-native';

import { useOAuthCallback } from '../use-oauth-callback';

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

describe('useOAuthCallback — one exchange per logical mount, and its result is kept', () => {
  it('delivers the result under StrictMode, whose simulated unmount used to discard it', async () => {
    const exchange = jest.fn(async () => 'session');
    const onSuccess = jest.fn();

    const { result } = await renderHook(() => useOAuthCallback<string>({ exchange, onSuccess }), {
      wrapper: StrictMode,
    });

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.data).toBe('session');
    expect(exchange).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledWith('session');
  });

  it('delivers the error under StrictMode', async () => {
    const onError = jest.fn();

    const { result } = await renderHook(
      () =>
        useOAuthCallback<string>({
          exchange: () => Promise.reject(new Error('401')),
          onError,
        }),
      { wrapper: StrictMode },
    );

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('survives a parent re-render with inline callbacks while the request is in flight', async () => {
    const pending = deferred<string>();
    const exchange = jest.fn(() => pending.promise);
    const firstOnSuccess = jest.fn();
    const latestOnSuccess = jest.fn();
    let bump: () => void = () => undefined;
    let status = '';

    function Page(): ReactElement {
      const [tick, setTick] = useState<number>(0);
      bump = () => setTick((n) => n + 1);
      const state = useOAuthCallback<string>({
        exchange: () => exchange(),
        onSuccess: (value) => (tick === 0 ? firstOnSuccess(value) : latestOnSuccess(value)),
      });
      status = state.status;
      return <Text>{state.status}</Text>;
    }

    await render(<Page />);
    await act(async () => bump());
    await act(async () => pending.resolve('session'));

    await waitFor(() => expect(status).toBe('success'));
    expect(exchange).toHaveBeenCalledTimes(1);
    expect(firstOnSuccess).not.toHaveBeenCalled();
    expect(latestOnSuccess).toHaveBeenCalledWith('session');
  });

  it('still drops the result after a real unmount under StrictMode', async () => {
    const pending = deferred<string>();
    const onSuccess = jest.fn();

    const { unmount } = await renderHook(
      () => useOAuthCallback<string>({ exchange: () => pending.promise, onSuccess }),
      { wrapper: StrictMode },
    );
    await unmount();
    await act(async () => pending.resolve('late'));

    expect(onSuccess).not.toHaveBeenCalled();
  });
});
