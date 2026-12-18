import { act, fireEvent, render } from '@testing-library/react-native';
import { useEffect } from 'react';
import { Pressable, Text } from 'react-native';

import { ErrorBoundary } from '../ErrorBoundary';
import { useErrorHandler } from '../useErrorHandler';

function Boom({ fail }: { fail: boolean }) {
  if (fail) throw new Error('kaboom');
  return <Text>ok</Text>;
}

let consoleSpy: jest.SpyInstance;

beforeEach(() => {
  consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  consoleSpy.mockRestore();
});

describe('ErrorBoundary', () => {
  test('renders children when nothing throws', async () => {
    const { getByText } = await render(
      <ErrorBoundary fallback={<Text>fallback</Text>}>
        <Boom fail={false} />
      </ErrorBoundary>
    );
    expect(getByText('ok')).toBeTruthy();
  });

  test('renders the static fallback and reports the error', async () => {
    const onError = jest.fn();
    const { getByText } = await render(
      <ErrorBoundary fallback={<Text>fallback</Text>} onError={onError}>
        <Boom fail />
      </ErrorBoundary>
    );
    expect(getByText('fallback')).toBeTruthy();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][0].message).toBe('kaboom');
    expect(onError.mock.calls[0][1]).toHaveProperty('componentStack');
  });

  test('render-prop fallback receives the error and reset clears it', async () => {
    let fail = true;
    function Flaky() {
      return <Boom fail={fail} />;
    }
    const { getByText } = await render(
      <ErrorBoundary
        fallback={({ error, reset }) => (
          <Pressable accessibilityRole="button" onPress={reset}>
            <Text>{`retry ${error.message}`}</Text>
          </Pressable>
        )}>
        <Flaky />
      </ErrorBoundary>
    );
    fail = false;
    await fireEvent.press(getByText('retry kaboom'));
    expect(getByText('ok')).toBeTruthy();
  });

  test('resets when resetKeys change', async () => {
    const { getByText, rerender } = await render(
      <ErrorBoundary fallback={<Text>fallback</Text>} resetKeys={['/a']}>
        <Boom fail />
      </ErrorBoundary>
    );
    expect(getByText('fallback')).toBeTruthy();
    await rerender(
      <ErrorBoundary fallback={<Text>fallback</Text>} resetKeys={['/b']}>
        <Boom fail={false} />
      </ErrorBoundary>
    );
    expect(getByText('ok')).toBeTruthy();
  });
});

describe('useErrorHandler', () => {
  function Thrower({ value }: { value: unknown }) {
    const throwError = useErrorHandler();
    useEffect(() => {
      throwError(value);
    }, [throwError, value]);
    return <Text>alive</Text>;
  }

  test('re-throws async errors into the nearest boundary, wrapping non-errors', async () => {
    const onError = jest.fn();
    const { findByText } = await render(
      <ErrorBoundary fallback={<Text>caught</Text>} onError={onError}>
        <Thrower value="plain string" />
      </ErrorBoundary>
    );
    expect(await findByText('caught')).toBeTruthy();
    expect(onError.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(onError.mock.calls[0][0].message).toBe('plain string');
  });

  test('drops aborts instead of crashing the screen', async () => {
    const abort = Object.assign(new Error('aborted'), { name: 'AbortError' });
    const cancelled = Object.assign(new Error('cancelled'), { isCancelledError: true });
    const { getAllByText } = await render(
      <ErrorBoundary fallback={<Text>caught</Text>}>
        <Thrower value={abort} />
        <Thrower value={cancelled} />
      </ErrorBoundary>
    );
    await act(async () => undefined);
    expect(getAllByText('alive')).toHaveLength(2);
  });
});
