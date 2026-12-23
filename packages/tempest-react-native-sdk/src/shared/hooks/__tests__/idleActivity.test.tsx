import { act, fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { TempestProvider } from '../../../core/providers/TempestProvider';
import { createMemoryStorage } from '../../../storage/memoryStorage';
import { IdleActivityBoundary } from '../IdleActivityBoundary';
import { useIdle } from '../useIdle';

jest.mock('react-native-gesture-handler', () => ({
  GestureHandlerRootView: jest.requireActual<typeof import('react-native')>('react-native').View,
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: unknown }) => children,
}));

function IdleProbe() {
  const idle = useIdle(1000);
  return <Text>{idle ? 'idle' : 'active'}</Text>;
}

async function advance(ms: number): Promise<void> {
  await act(() => {
    jest.advanceTimersByTime(ms);
  });
}

describe('idle activity without a hand-wired root view', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('TempestProvider reports touches anywhere in the app to useIdle', async () => {
    const { findByText, getByText } = await render(
      <TempestProvider storage={createMemoryStorage()}>
        <IdleProbe />
      </TempestProvider>
    );
    await advance(1000);
    expect(await findByText('idle')).toBeTruthy();
    await fireEvent(getByText('idle'), 'touchStart');
    expect(getByText('active')).toBeTruthy();
  });

  test('IdleActivityBoundary reports touches and still calls its own onTouchStart', async () => {
    const onTouchStart = jest.fn();
    const { getByText } = await render(
      <IdleActivityBoundary onTouchStart={onTouchStart}>
        <IdleProbe />
      </IdleActivityBoundary>
    );
    await advance(1000);
    expect(getByText('idle')).toBeTruthy();
    await fireEvent(getByText('idle'), 'touchStart', { nativeEvent: {} });
    expect(getByText('active')).toBeTruthy();
    expect(onTouchStart).toHaveBeenCalledTimes(1);
  });
});
