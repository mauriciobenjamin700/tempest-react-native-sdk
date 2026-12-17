import { act, render, screen } from '@testing-library/react-native';
import { Suspense } from 'react';
import { Text } from 'react-native';

import { lazyWithRetry } from '../lazy-with-retry';
import { SessionSupersededError, withSession } from '../with-session';

describe('withSession', () => {
  it('passes the result through while the session holds', async () => {
    const guarded = withSession({ sessionKey: () => 'a' }, async (n: number) => n * 2);
    await expect(guarded(21)).resolves.toBe(42);
  });

  it('discards the result and the error when the session changed', async () => {
    let key: string | null = 'a';
    const scope = { sessionKey: () => key };
    const ok = withSession(scope, async () => {
      key = 'b';
      return 'stale';
    });
    await expect(ok()).rejects.toBeInstanceOf(SessionSupersededError);
    key = 'a';
    const failing = withSession(scope, async () => {
      key = null;
      throw new Error('500');
    });
    await expect(failing()).rejects.toBeInstanceOf(SessionSupersededError);
  });

  it('does not guard an operation started while signed out', async () => {
    let key: string | null = null;
    const guarded = withSession({ sessionKey: () => key }, async () => {
      key = 'a';
      return 'ok';
    });
    await expect(guarded()).resolves.toBe('ok');
  });
});

describe('lazyWithRetry', () => {
  it('retries a failed import and renders the component', async () => {
    jest.useFakeTimers();
    const Loaded = () => <Text>loaded</Text>;
    const factory = jest
      .fn<Promise<{ default: typeof Loaded }>, []>()
      .mockRejectedValueOnce(new Error('chunk'))
      .mockResolvedValue({ default: Loaded });
    const Lazy = lazyWithRetry(factory, { initialDelay: 10 });
    await render(
      <Suspense fallback={<Text>loading</Text>}>
        <Lazy />
      </Suspense>
    );
    await act(async () => {
      await jest.advanceTimersByTimeAsync(20);
    });
    expect(screen.getByText('loaded')).toBeTruthy();
    expect(factory).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });

  it('forgets a final failure so preload can try again', async () => {
    const factory = jest
      .fn<Promise<{ default: () => null }>, []>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({ default: () => null });
    const Lazy = lazyWithRetry(factory, { retries: 1 });
    await expect(Lazy.preload()).rejects.toThrow('offline');
    await expect(Lazy.preload()).resolves.toEqual({ default: expect.any(Function) });
  });
});
