import { renderHook, waitFor } from '@testing-library/react-native';
import { useOAuthCallback } from '../use-oauth-callback';

describe('useOAuthCallback', () => {
  it('calls exchange exactly once and exposes the resolved value', async () => {
    const exchange = jest.fn().mockResolvedValue({ token: 'abc' });
    const onSuccess = jest.fn();
    const { result } = await renderHook(() => useOAuthCallback({ exchange, onSuccess }));
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.data).toEqual({ token: 'abc' });
    expect(onSuccess).toHaveBeenCalledWith({ token: 'abc' });
    expect(exchange).toHaveBeenCalledTimes(1);
  });

  it('captures errors and invokes onError', async () => {
    const exchange = jest.fn().mockRejectedValue(new Error('boom'));
    const onError = jest.fn();
    const { result } = await renderHook(() => useOAuthCallback({ exchange, onError }));
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error).toBeInstanceOf(Error);
    expect(onError).toHaveBeenCalled();
  });
});

describe('useOAuthCallback — cancellation and callbacks', () => {
  it('skips the callbacks when unmounted before the exchange settles', async () => {
    let release: (value: string) => void = () => undefined;
    const onSuccess = jest.fn();
    const { unmount, result } = await renderHook(() =>
      useOAuthCallback<string>({
        exchange: () => new Promise<string>((resolve) => (release = resolve)),
        onSuccess,
      }),
    );
    expect(result.current.status).toBe('pending');

    await unmount();
    release('token');
    await Promise.resolve();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('skips onError when unmounted before the rejection lands', async () => {
    let fail: (reason: unknown) => void = () => undefined;
    const onError = jest.fn();
    const { unmount } = await renderHook(() =>
      useOAuthCallback<string>({
        exchange: () => new Promise<string>((_resolve, reject) => (fail = reject)),
        onError,
      }),
    );

    await unmount();
    fail(new Error('late'));
    await Promise.resolve();
    expect(onError).not.toHaveBeenCalled();
  });

  it('works without onSuccess or onError handlers', async () => {
    const { result } = await renderHook(() =>
      useOAuthCallback<string>({ exchange: async () => 'ok' }),
    );
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.data).toBe('ok');
    expect(result.current.loading).toBe(false);
  });
});
