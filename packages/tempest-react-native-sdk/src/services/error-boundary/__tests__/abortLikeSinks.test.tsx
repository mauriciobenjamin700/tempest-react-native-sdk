import { act, render } from '@testing-library/react-native';
import { useEffect } from 'react';
import { Text } from 'react-native';

import { ErrorState } from '../../../shared/components/ui/ErrorState';
import { createHttpClient } from '../../../shared/utils/request';
import { isAbortLikeError } from '../../http/errors';
import { ErrorBoundary } from '../ErrorBoundary';
import { useErrorHandler } from '../useErrorHandler';

function named(name: string): Error {
  return Object.assign(new Error(name), { name });
}

const SUPERSEDED = ['AbortError', 'SessionSupersededError', 'ResumableUploadSupersededError'];

let consoleSpy: jest.SpyInstance;

beforeEach(() => {
  consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  consoleSpy.mockRestore();
});

function Thrower({ value }: { value: unknown }) {
  const throwError = useErrorHandler();
  useEffect(() => {
    throwError(value);
  }, [throwError, value]);
  return <Text>alive</Text>;
}

async function survives(value: unknown): Promise<boolean> {
  const screen = await render(
    <ErrorBoundary fallback={<Text>caught</Text>}>
      <Thrower value={value} />
    </ErrorBoundary>
  );
  await act(async () => undefined);
  return screen.queryByText('alive') !== null;
}

async function cancelledHttpError(): Promise<unknown> {
  const controller = new AbortController();
  controller.abort();
  const client = createHttpClient({
    baseURL: 'https://api.example.com',
    fetcher: jest.fn(async () => {
      throw named('AbortError');
    }),
  });
  return client.get('/x', { signal: controller.signal }).catch((error: unknown) => error);
}

describe('abort-like errors after the isAbortLikeError dedup (#99)', () => {
  test.each(SUPERSEDED)('useErrorHandler drops %s', async (name) => {
    expect(await survives(named(name))).toBe(true);
  });

  test('useErrorHandler drops a cancelled createHttpClient error, which isAbortLikeError alone misses', async () => {
    const error = await cancelledHttpError();
    expect(error).toMatchObject({ name: 'RequestCancelledError', isCancelledError: true });
    expect(isAbortLikeError(error)).toBe(false);
    expect(await survives(error)).toBe(true);
  });

  test.each([named('TimeoutError'), new Error('boom'), 'plain string'])(
    'useErrorHandler still throws %p',
    async (value) => {
      expect(await survives(value)).toBe(false);
    }
  );

  test.each(SUPERSEDED)('ErrorState renders nothing for %s', async (name) => {
    const { queryByTestId } = await render(<ErrorState testID="err" error={named(name)} />);
    expect(queryByTestId('err')).toBeNull();
  });

  test.each([
    Object.assign(new Error('cancelled'), { name: 'RequestCancelledError', isCancelledError: true }),
    named('TimeoutError'),
    new Error('boom'),
  ])('ErrorState keeps rendering %p, as before', async (error) => {
    const { queryByTestId } = await render(<ErrorState testID="err" error={error} />);
    expect(queryByTestId('err')).toBeTruthy();
  });
});
