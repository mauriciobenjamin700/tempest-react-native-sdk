import { renderHook, waitFor } from '@testing-library/react-native';

import { getInitialPushResponse } from '../listeners';
import { usePushNotificationListeners } from '../../../shared/hooks/usePushSubscription';

const tap = {
  actionIdentifier: 'expo.modules.notifications.actions.DEFAULT',
  notification: { request: { identifier: 'n-1', content: { data: { url: '/orders/1' } } } },
};

jest.mock('expo-notifications', () => ({
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  getLastNotificationResponse: jest.fn(() => null),
  clearLastNotificationResponse: jest.fn(),
}));

const Notifications = jest.requireMock('expo-notifications') as Record<string, jest.Mock>;

beforeEach(() => {
  jest.clearAllMocks();
  Notifications.getLastNotificationResponse.mockReturnValue(null);
});

describe('getInitialPushResponse', () => {
  it('returns the tap that opened the app, or null', async () => {
    await expect(getInitialPushResponse()).resolves.toBeNull();
    Notifications.getLastNotificationResponse.mockReturnValue(tap);
    await expect(getInitialPushResponse()).resolves.toBe(tap);
    expect(Notifications.clearLastNotificationResponse).not.toHaveBeenCalled();
  });

  it('clears the response when asked, so it is handled once', async () => {
    Notifications.getLastNotificationResponse.mockReturnValue(tap);
    await expect(getInitialPushResponse({ clear: true })).resolves.toBe(tap);
    expect(Notifications.clearLastNotificationResponse).toHaveBeenCalledTimes(1);
  });
});

describe('usePushNotificationListeners initial response', () => {
  it('hands the opening tap to onResponse once when includeInitialResponse is set', async () => {
    Notifications.getLastNotificationResponse.mockReturnValue(tap);
    const onResponse = jest.fn();
    await renderHook(() => usePushNotificationListeners({ onResponse, includeInitialResponse: true }));
    await waitFor(() => expect(onResponse).toHaveBeenCalledWith(tap));
    expect(Notifications.clearLastNotificationResponse).toHaveBeenCalledTimes(1);
  });

  it('does not deliver the opening tap twice when the listener also reports it', async () => {
    Notifications.getLastNotificationResponse.mockReturnValue(tap);
    Notifications.addNotificationResponseReceivedListener.mockImplementationOnce(
      (listener: (response: unknown) => void) => {
        listener(tap);
        return { remove: jest.fn() };
      }
    );
    const onResponse = jest.fn();
    await renderHook(() => usePushNotificationListeners({ onResponse, includeInitialResponse: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(onResponse).toHaveBeenCalledTimes(1);
  });

  it('leaves the opening tap alone by default', async () => {
    Notifications.getLastNotificationResponse.mockReturnValue(tap);
    const onResponse = jest.fn();
    await renderHook(() => usePushNotificationListeners({ onResponse }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(onResponse).not.toHaveBeenCalled();
    expect(Notifications.getLastNotificationResponse).not.toHaveBeenCalled();
  });
});
