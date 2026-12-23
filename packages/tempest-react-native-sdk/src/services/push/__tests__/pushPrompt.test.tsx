import { act, fireEvent, renderHook, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { PermissionAsk } from '../../permissions/promptTypes';
import { ModalsProvider } from '../../../shared/components/ui/ModalsManager';
import { usePushSubscription } from '../../../shared/hooks/usePushSubscription';
import { MissingProviderError } from '../../../shared/utils/missingProviderError';
import { createMemoryStorage } from '../../../storage/memoryStorage';
import { ExpoPushClient, PushPermissionDeniedError } from '../push-client';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 5 },
  IosAuthorizationStatus: { PROVISIONAL: 3 },
  getPermissionsAsync: jest.fn(async () => ({ granted: false, status: 'undetermined', canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted' })),
  setNotificationChannelAsync: jest.fn(async () => null),
  getExpoPushTokenAsync: jest.fn(async () => ({ type: 'expo', data: 'ExponentPushToken[abc]' })),
  unregisterForNotificationsAsync: jest.fn(async () => undefined),
}));

const Notifications = jest.requireMock('expo-notifications') as Record<string, jest.Mock>;

beforeEach(() => {
  jest.clearAllMocks();
  Notifications.getPermissionsAsync.mockResolvedValue({ granted: false, status: 'undetermined', canAskAgain: true });
});

describe('ExpoPushClient with prompt', () => {
  it('does not ask the system when the prompt is dismissed', async () => {
    const ask: PermissionAsk = jest.fn(async () => 'undetermined' as const);
    const client = new ExpoPushClient({ onSubscribe: jest.fn(), storage: createMemoryStorage() });

    await expect(client.subscribe({ prompt: ask })).rejects.toBeInstanceOf(PushPermissionDeniedError);
    expect(ask).toHaveBeenCalledWith('notifications', expect.objectContaining({ driver: expect.any(Object) }));
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('asks the system through the driver after "Permitir"', async () => {
    const ask: PermissionAsk = jest.fn(async (_kind, options) => {
      await options?.driver?.request();
      Notifications.getPermissionsAsync.mockResolvedValue({ granted: true, status: 'granted' });
      return 'granted' as const;
    });
    const onSubscribe = jest.fn();
    const client = new ExpoPushClient({ onSubscribe, storage: createMemoryStorage() });

    const token = await client.subscribe({ prompt: { ask, title: 'Avisos' } });

    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(ask).toHaveBeenCalledWith('notifications', expect.objectContaining({ title: 'Avisos' }));
    expect(onSubscribe).toHaveBeenCalledWith(token);
  });
});

describe('usePushSubscription with prompt', () => {
  it('reports a missing ModalsProvider on error without asking the system', async () => {
    const { result } = await renderHook(() =>
      usePushSubscription({ onSubscribe: jest.fn(), storage: createMemoryStorage() }),
    );
    await act(async () => {
      await result.current.subscribe({ prompt: true });
    });
    expect(result.current.error).toBeInstanceOf(MissingProviderError);
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('shows the prompt and keeps the system dialog for later on "Agora não"', async () => {
    const wrapper = ({ children }: { children: ReactNode }) => <ModalsProvider>{children}</ModalsProvider>;
    const { result } = await renderHook(
      () => usePushSubscription({ onSubscribe: jest.fn(), storage: createMemoryStorage() }),
      { wrapper },
    );
    let pending!: Promise<void>;
    await act(async () => {
      pending = result.current.subscribe({ prompt: true });
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Agora não' }));
    await act(async () => {
      await pending;
    });

    expect(result.current.error).toBeInstanceOf(PushPermissionDeniedError);
    expect(result.current.permission).toBe('default');
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });
});
