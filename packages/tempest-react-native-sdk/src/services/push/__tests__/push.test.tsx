import { act, renderHook, waitFor } from '@testing-library/react-native';

import { addPushResponseListener, configureForegroundNotifications } from '../listeners';
import {
  ExpoPushClient,
  mapPushPermission,
  PushPermissionDeniedError,
  PushTokenUnavailableError,
  PushUnsubscribeError,
  PushUnsupportedError,
} from '../push-client';
import { isPushSupported, urlBase64ToUint8Array } from '../utils';
import {
  usePushNotificationListeners,
  usePushSubscription,
} from '../../../shared/hooks/usePushSubscription';
import { createMemoryStorage } from '../../../storage/memoryStorage';
import { PUSH_ERROR_MESSAGES } from '../../i18n/messages/pushErrors';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 5 },
  IosAuthorizationStatus: { PROVISIONAL: 3 },
  getPermissionsAsync: jest.fn(async () => ({ granted: false, status: 'undetermined' })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted' })),
  setNotificationChannelAsync: jest.fn(async () => null),
  getExpoPushTokenAsync: jest.fn(async () => ({ type: 'expo', data: 'ExponentPushToken[abc]' })),
  getDevicePushTokenAsync: jest.fn(async () => ({ type: 'ios', data: 'apns' })),
  unregisterForNotificationsAsync: jest.fn(async () => undefined),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn((listener: (r: unknown) => void) => {
    listener({ actionIdentifier: 'tap' });
    return { remove: jest.fn() };
  }),
  setNotificationHandler: jest.fn(),
}));

const Notifications = jest.requireMock('expo-notifications') as Record<string, jest.Mock>;

beforeEach(() => {
  jest.clearAllMocks();
  Notifications.getPermissionsAsync.mockResolvedValue({ granted: false, status: 'undetermined' });
});

describe('push utils', () => {
  it('decodes a VAPID key and reports support on native', () => {
    expect(Array.from(urlBase64ToUint8Array('AQID'))).toEqual([1, 2, 3]);
    expect(isPushSupported()).toBe(true);
  });

  it('maps permissions onto the browser vocabulary', () => {
    expect(mapPushPermission({ granted: false, status: 'undetermined' } as never)).toBe('default');
    expect(mapPushPermission({ granted: false, status: 'denied' } as never)).toBe('denied');
    expect(mapPushPermission({ granted: false, status: 'denied', ios: { status: 3 } } as never)).toBe(
      'granted'
    );
    expect(mapPushPermission(null)).toBe('unsupported');
  });
});

describe('ExpoPushClient', () => {
  it('subscribes with an Expo token and forwards it to the backend', async () => {
    const onSubscribe = jest.fn();
    const client = new ExpoPushClient({ onSubscribe, projectId: 'p1' });
    const token = await client.subscribe();
    expect(token).toEqual({ type: 'expo', data: 'ExponentPushToken[abc]' });
    expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: 'p1' });
    expect(onSubscribe).toHaveBeenCalledWith(token);
    expect(await client.getSubscription()).toEqual(token);
  });

  it('throws when the permission is denied', async () => {
    Notifications.requestPermissionsAsync.mockResolvedValueOnce({ granted: false, status: 'denied' });
    const client = new ExpoPushClient({ onSubscribe: jest.fn() });
    await expect(client.subscribe()).rejects.toBeInstanceOf(PushPermissionDeniedError);
  });

  it('unregisters the device even when the backend delete fails', async () => {
    const client = new ExpoPushClient({
      tokenType: 'device',
      onSubscribe: jest.fn(),
      onUnsubscribe: jest.fn(async () => {
        throw new Error('offline');
      }),
    });
    await client.subscribe();
    const failure = client.unsubscribe();
    await expect(failure).rejects.toBeInstanceOf(PushUnsubscribeError);
    await expect(failure).rejects.toMatchObject({ deviceUnsubscribed: true, token: { data: 'apns' } });
    expect(Notifications.unregisterForNotificationsAsync).toHaveBeenCalled();
    expect(await client.unsubscribe()).toBe(false);
  });
});

describe('ExpoPushClient subscribe failures', () => {
  it('rolls the device registration back when onSubscribe fails', async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: true, status: 'granted' });
    const storage = createMemoryStorage();
    const backendError = new Error('backend down');
    const client = new ExpoPushClient({
      onSubscribe: jest.fn(async () => {
        throw backendError;
      }),
      storage,
    });
    await expect(client.subscribe()).rejects.toBe(backendError);
    expect(Notifications.unregisterForNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(await storage.getItem('@tempest/push-subscribed')).toBeNull();
    expect(await client.getSubscription()).toBeNull();
    expect(await client.isSubscribed()).toBe(false);
  });

  it('keeps an earlier subscription when a re-subscribe fails', async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: true, status: 'granted' });
    const storage = createMemoryStorage({ '@tempest/push-subscribed': '1' });
    const client = new ExpoPushClient({
      onSubscribe: jest.fn(async () => {
        throw new Error('backend down');
      }),
      storage,
    });
    await expect(client.subscribe()).rejects.toThrow('backend down');
    expect(Notifications.unregisterForNotificationsAsync).not.toHaveBeenCalled();
    expect(await storage.getItem('@tempest/push-subscribed')).toBe('1');
    expect(await client.isSubscribed()).toBe(true);
  });

  it('keeps a subscription made in this run when a later re-subscribe fails', async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: true, status: 'granted' });
    const storage = createMemoryStorage();
    const onSubscribe = jest.fn(async () => undefined);
    const client = new ExpoPushClient({ onSubscribe, storage });
    await client.subscribe();
    onSubscribe.mockRejectedValueOnce(new Error('backend down'));
    await expect(client.subscribe()).rejects.toThrow('backend down');
    expect(Notifications.unregisterForNotificationsAsync).not.toHaveBeenCalled();
    expect(await client.getSubscription()).toEqual({ type: 'expo', data: 'ExponentPushToken[abc]' });
  });

  it('wraps a token failure in PushTokenUnavailableError', async () => {
    const cause = new Error('No "projectId" found');
    Notifications.getExpoPushTokenAsync.mockRejectedValueOnce(cause);
    const onSubscribe = jest.fn();
    const client = new ExpoPushClient({ onSubscribe, storage: createMemoryStorage() });
    const failure = client.subscribe();
    await expect(failure).rejects.toBeInstanceOf(PushTokenUnavailableError);
    await expect(failure).rejects.toMatchObject({ cause, tokenType: 'expo' });
    expect(onSubscribe).not.toHaveBeenCalled();
  });
});

describe('ExpoPushClient after a cold start', () => {
  it('fetches the token again and releases the device on unsubscribe', async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: true, status: 'granted' });
    const onUnsubscribe = jest.fn();
    const storage = createMemoryStorage({ '@tempest/push-subscribed': '1' });
    const client = new ExpoPushClient({ onSubscribe: jest.fn(), onUnsubscribe, storage });
    expect(await client.isSubscribed()).toBe(true);
    expect(await client.unsubscribe()).toBe(true);
    expect(onUnsubscribe).toHaveBeenCalledWith({ type: 'expo', data: 'ExponentPushToken[abc]' });
    expect(Notifications.unregisterForNotificationsAsync).toHaveBeenCalledTimes(1);
  });

  it('never re-registers a device after an explicit unsubscribe', async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: true, status: 'granted' });
    const storage = createMemoryStorage();
    const first = new ExpoPushClient({ onSubscribe: jest.fn(), storage });
    await first.subscribe();
    await first.unsubscribe();
    Notifications.getExpoPushTokenAsync.mockClear();
    const restarted = new ExpoPushClient({ onSubscribe: jest.fn(), storage });
    expect(await restarted.isSubscribed()).toBe(false);
    expect(await restarted.getSubscription()).toBeNull();
    expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
  });

  it('does not register a device that granted permission but never subscribed', async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: true, status: 'granted' });
    const client = new ExpoPushClient({ onSubscribe: jest.fn(), storage: createMemoryStorage() });
    expect(await client.isSubscribed()).toBe(false);
    expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
  });

  it('reports no subscription without permission', async () => {
    const client = new ExpoPushClient({ onSubscribe: jest.fn() });
    expect(await client.getSubscription()).toBeNull();
    expect(await client.unsubscribe()).toBe(false);
    expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
  });
});

describe('listeners', () => {
  it('forwards responses and installs a foreground handler with defaults', async () => {
    const listener = jest.fn();
    addPushResponseListener(listener);
    expect(listener).toHaveBeenCalledWith({ actionIdentifier: 'tap' });

    configureForegroundNotifications({ shouldPlaySound: false });
    const handler = Notifications.setNotificationHandler.mock.calls[0][0];
    await expect(handler.handleNotification({})).resolves.toEqual({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    });
  });
});

describe('usePushSubscription', () => {
  it('tracks permission, token and subscription state', async () => {
    const onSubscribe = jest.fn();
    const { result } = await renderHook(() => usePushSubscription({ onSubscribe }));
    await waitFor(() => expect(result.current.permission).toBe('default'));
    expect(result.current.subscribed).toBe(false);

    Notifications.getPermissionsAsync.mockResolvedValue({ granted: true, status: 'granted' });
    await act(async () => {
      await result.current.subscribe();
    });
    expect(result.current.subscribed).toBe(true);
    expect(result.current.permission).toBe('granted');
    expect(result.current.token?.data).toBe('ExponentPushToken[abc]');

    await act(async () => {
      await result.current.unsubscribe();
    });
    expect(result.current.subscribed).toBe(false);
  });

  it('restores the subscription on mount after a cold start', async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: true, status: 'granted' });
    const onUnsubscribe = jest.fn();
    const storage = createMemoryStorage({ '@tempest/push-subscribed': '1' });
    const { result } = await renderHook(() =>
      usePushSubscription({ onSubscribe: jest.fn(), onUnsubscribe, storage })
    );
    await waitFor(() => expect(result.current.subscribed).toBe(true));
    await act(async () => {
      await result.current.unsubscribe();
    });
    expect(onUnsubscribe).toHaveBeenCalled();
    expect(result.current.subscribed).toBe(false);
  });

  it('does not report a never-subscribed device as subscribed on mount', async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: true, status: 'granted' });
    const storage = createMemoryStorage();
    const { result } = await renderHook(() => usePushSubscription({ onSubscribe: jest.fn(), storage }));
    await waitFor(() => expect(result.current.permission).toBe('granted'));
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.subscribed).toBe(false);
    expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
  });

  it('reports a subscribe failure through error without rejecting', async () => {
    Notifications.requestPermissionsAsync.mockResolvedValueOnce({ granted: false, status: 'denied' });
    const { result } = await renderHook(() =>
      usePushSubscription({ onSubscribe: jest.fn(), storage: createMemoryStorage() })
    );
    await waitFor(() => expect(result.current.permission).toBe('default'));
    await act(async () => {
      await expect(result.current.subscribe()).resolves.toBeUndefined();
    });
    expect(result.current.error).toBeInstanceOf(PushPermissionDeniedError);
    expect(result.current.subscribed).toBe(false);
    expect(result.current.loading).toBe(false);
  });

  it('reports an unsubscribe failure through error without rejecting', async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: true, status: 'granted' });
    const storage = createMemoryStorage({ '@tempest/push-subscribed': '1' });
    const onUnsubscribe = jest.fn(async () => {
      throw new Error('offline');
    });
    const { result } = await renderHook(() =>
      usePushSubscription({ onSubscribe: jest.fn(), onUnsubscribe, storage })
    );
    await waitFor(() => expect(result.current.subscribed).toBe(true));
    await act(async () => {
      await expect(result.current.unsubscribe()).resolves.toBeUndefined();
    });
    expect(result.current.error).toBeInstanceOf(PushUnsubscribeError);
    expect(result.current.subscribed).toBe(false);
  });

  it('wires listeners for the component lifetime', async () => {
    const onResponse = jest.fn();
    const { unmount } = await renderHook(() => usePushNotificationListeners({ onResponse }));
    expect(onResponse).toHaveBeenCalledWith({ actionIdentifier: 'tap' });
    await unmount();
  });
});

describe('push error codes', () => {
  test('keep the pt-BR messages and carry a code the catalog translates', () => {
    const errors = [
      new PushUnsupportedError(),
      new PushPermissionDeniedError(),
      new PushTokenUnavailableError('expo', null),
      new PushUnsubscribeError({ type: 'expo', value: 'x' } as never, true, null),
    ];
    expect(errors.map((error) => error.code)).toEqual(['unsupported', 'permissionDenied', 'tokenUnavailable', 'unsubscribeFailed']);
    for (const error of errors) {
      expect(error.message).toBe(PUSH_ERROR_MESSAGES['pt-BR'][`tempest.push.${error.code}`]);
    }
    expect(errors[0].message).toBe('Push não suportado nesta plataforma.');
    expect(PUSH_ERROR_MESSAGES.en['tempest.push.permissionDenied']).toBe('The user denied the notification permission.');
  });
});
