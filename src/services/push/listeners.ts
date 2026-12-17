import * as Notifications from 'expo-notifications';

import { isPushSupported } from './utils';

/** A notification delivered to the app. */
export type PushNotification = Notifications.Notification;

/** The user's interaction with a notification (tap or action button). */
export type PushNotificationResponse = Notifications.NotificationResponse;

/** How a notification that arrives while the app is open is presented. */
export interface ForegroundNotificationBehavior {
  /** Show the banner. Default `true`. */
  shouldShowBanner?: boolean;
  /** Keep it in the notification list. Default `true`. */
  shouldShowList?: boolean;
  /** Play the sound. Default `true`. */
  shouldPlaySound?: boolean;
  /** Apply the badge count (iOS). Default `false`. */
  shouldSetBadge?: boolean;
}

/**
 * Subscribe to notifications received while the app runs. Native-only API —
 * the web SDK leaves message handling to the service worker. A no-op off
 * Android/iOS.
 *
 * @param listener - Called with each notification.
 * @returns A function that removes the listener.
 */
export function addPushNotificationListener(
  listener: (notification: PushNotification) => void
): () => void {
  if (!isPushSupported()) return () => undefined;
  const subscription = Notifications.addNotificationReceivedListener(listener);
  return () => subscription.remove();
}

/**
 * Subscribe to the user's taps on notifications (route to a screen here). A
 * no-op off Android/iOS.
 *
 * @param listener - Called with each response.
 * @returns A function that removes the listener.
 */
export function addPushResponseListener(
  listener: (response: PushNotificationResponse) => void
): () => void {
  if (!isPushSupported()) return () => undefined;
  const subscription = Notifications.addNotificationResponseReceivedListener(listener);
  return () => subscription.remove();
}

/**
 * Decide how notifications are shown while the app is in the foreground —
 * without a handler Android hides them. Call once at startup.
 *
 * @param behavior - Presentation flags, or a function deciding per notification.
 */
export function configureForegroundNotifications(
  behavior:
    | ForegroundNotificationBehavior
    | ((notification: PushNotification) => ForegroundNotificationBehavior) = {}
): void {
  if (!isPushSupported()) return;
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const chosen = typeof behavior === 'function' ? behavior(notification) : behavior;
      return {
        shouldShowBanner: chosen.shouldShowBanner ?? true,
        shouldShowList: chosen.shouldShowList ?? true,
        shouldPlaySound: chosen.shouldPlaySound ?? true,
        shouldSetBadge: chosen.shouldSetBadge ?? false,
      };
    },
  });
}
