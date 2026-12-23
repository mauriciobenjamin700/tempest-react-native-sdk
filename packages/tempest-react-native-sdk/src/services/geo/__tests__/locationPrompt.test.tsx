import { act, fireEvent, renderHook, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { PermissionAsk } from '../../permissions/promptTypes';
import { ModalsProvider } from '../../../shared/components/ui/ModalsManager';
import { useGeolocation } from '../../../shared/hooks/useGeolocation';
import { usePositionTracker } from '../../../shared/hooks/usePositionTracker';
import { createPositionTracker } from '../create-position-tracker';
import { POSITION_PERMISSION_DENIED } from '../position-error';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('expo-location', () => ({
  Accuracy: { High: 4, Balanced: 3 },
  getForegroundPermissionsAsync: jest.fn(async () => ({ granted: false, status: 'undetermined', canAskAgain: true })),
  requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted' })),
  getCurrentPositionAsync: jest.fn(async () => ({
    coords: { latitude: 1, longitude: 2, accuracy: 5, altitude: null, altitudeAccuracy: null, heading: null, speed: null },
    timestamp: 1,
  })),
  watchPositionAsync: jest.fn(async () => ({ remove: jest.fn() })),
}));

const Location = jest.requireMock('expo-location') as Record<string, jest.Mock>;

const wrapper = ({ children }: { children: ReactNode }) => <ModalsProvider>{children}</ModalsProvider>;

beforeEach(() => {
  jest.clearAllMocks();
});

describe('location with prompt', () => {
  it('createPositionTracker treats "Agora não" as a refusal without asking the system', async () => {
    const ask: PermissionAsk = jest.fn(async () => 'undetermined' as const);
    const onError = jest.fn();
    const tracker = createPositionTracker({ prompt: ask, onError });
    tracker.start();
    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(onError.mock.calls[0][0].code).toBe(POSITION_PERMISSION_DENIED);
    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('createPositionTracker without prompt keeps asking the system directly', async () => {
    const tracker = createPositionTracker();
    tracker.start();
    await waitFor(() => expect(Location.watchPositionAsync).toHaveBeenCalled());
    expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
    tracker.stop();
  });

  it('useGeolocation shows the prompt and reads the position after "Permitir"', async () => {
    const { result } = await renderHook(() => useGeolocation({ prompt: true }), { wrapper });
    await act(async () => undefined);
    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Permitir' }));
    await waitFor(() => expect(result.current.coords).not.toBeNull());
    expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('useGeolocation reports a refusal on "Agora não" without asking the system', async () => {
    const { result } = await renderHook(() => useGeolocation({ prompt: { title: 'Onde você está?' } }), { wrapper });
    await act(async () => undefined);
    expect(screen.getByText('Onde você está?')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Agora não' }));
    await waitFor(() => expect(result.current.error?.code).toBe(POSITION_PERMISSION_DENIED));
    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('usePositionTracker routes start() through the prompt', async () => {
    const { result } = await renderHook(() => usePositionTracker({ prompt: true }), { wrapper });
    await act(async () => result.current.start());
    await fireEvent.press(screen.getByRole('button', { name: 'Agora não' }));
    await waitFor(() => expect(result.current.lastError?.code).toBe(POSITION_PERMISSION_DENIED));
    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });
});
