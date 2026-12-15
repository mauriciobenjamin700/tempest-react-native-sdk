import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { Platform } from 'react-native';

import { isPushSupported } from './utils';

/**
 * Notification permission, with the browser's vocabulary so code shared with
 * the web SDK keeps working: `"default"` is the native `"undetermined"`.
 */
export type PushPermission = 'granted' | 'denied' | 'default' | 'unsupported';

/** The token a backend needs to push to this device. */
export interface PushToken {
  /** `"expo"` for an Expo push token, `"ios"`/`"android"` for a raw APNs/FCM token. */
  type: string;
  /** The token itself. */
  data: string;
}

/** Android notification channel created before asking for a token. */
export interface PushAndroidChannel {
  /** Channel id. Default `"default"`. */
  id?: string;
  /** User-visible channel name. Default `"Default"`. */
  name?: string;
  /** Importance. Default `AndroidImportance.DEFAULT`. */
  importance?: AndroidImportance;
}

/** Configuration of {@link ExpoPushClient} and {@link usePushSubscription}. */
export interface PushClientConfig {
  /**
   * Persist the token on the backend. Native counterpart of the web SDK's
   * `onSubscribe(subscription)`: it receives a {@link PushToken} instead of a
   * `PushSubscriptionJSON`.
   */
  onSubscribe: (token: PushToken) => Promise<void> | void;
  /** Remove the token from the backend. A rejection still unregisters the device. */
  onUnsubscribe?: (token: PushToken) => Promise<void> | void;
  /**
   * `"expo"` (default) asks Expo's push service for a token; `"device"` returns
   * the raw FCM/APNs token for a backend that talks to them directly.
   */
  tokenType?: 'expo' | 'device';
  /** EAS project id for `getExpoPushTokenAsync`. Defaults to the one in app config. */
  projectId?: string;
  /** Channel created on Android 13+ before the permission prompt. */
  androidChannel?: PushAndroidChannel;
}

/** Thrown when push is not available on this platform. */
export class PushUnsupportedError extends Error {
  constructor() {
    super('Push não suportado nesta plataforma.');
    this.name = 'PushUnsupportedError';
  }
}

/** Thrown when the user refuses the notification permission. */
export class PushPermissionDeniedError extends Error {
  constructor() {
    super('Permissão de notificação negada pelo usuário.');
    this.name = 'PushPermissionDeniedError';
  }
}

/**
 * Thrown by {@link ExpoPushClient.unsubscribe} when `onUnsubscribe` failed. The
 * device was still unregistered, so only the backend row is left behind.
 */
export class PushUnsubscribeError extends Error {
  /** The token whose backend delete failed. */
  readonly token: PushToken;
  /** Whether unregistering the device succeeded. */
  readonly deviceUnsubscribed: boolean;

  /**
   * @param token - The token whose backend delete failed.
   * @param deviceUnsubscribed - Whether the device was unregistered.
   * @param cause - What `onUnsubscribe` threw.
   */
  constructor(token: PushToken, deviceUnsubscribed: boolean, cause: unknown) {
    super('Falha ao remover a inscrição de push no backend.', { cause });
    this.name = 'PushUnsubscribeError';
    this.token = token;
    this.deviceUnsubscribed = deviceUnsubscribed;
  }
}

/**
 * Map an `expo-notifications` permission response onto {@link PushPermission}.
 *
 * @param response - The response, or `null` when unsupported.
 * @returns The permission; iOS provisional authorization counts as granted.
 */
export function mapPushPermission(
  response: Notifications.NotificationPermissionsStatus | null
): PushPermission {
  if (!response) return 'unsupported';
  const provisional = response.ios?.status === IosAuthorizationStatus.PROVISIONAL;
  if (response.granted || provisional) return 'granted';
  if (response.status === 'undetermined') return 'default';
  return 'denied';
}

/**
 * Device-side push helper over `expo-notifications` — the native equivalent of
 * the web SDK's `WebPushClient`, with the same `subscribe` / `unsubscribe` /
 * `isSubscribed` flow and the same "always release the device" unsubscribe
 * rule. The transport to the backend stays with the app via `onSubscribe` /
 * `onUnsubscribe`.
 *
 * Divergences: `permission()` is asynchronous (`getPermission`), and the
 * "subscription" is a token. `expo-notifications` keeps no "is subscribed"
 * flag, so the client remembers the token it registered during this run.
 */
export class ExpoPushClient {
  private readonly config: PushClientConfig;
  private token: PushToken | null = null;

  constructor(config: PushClientConfig) {
    this.config = config;
  }

  /** Whether the platform supports remote push. */
  static isSupported(): boolean {
    return isPushSupported();
  }

  /** Current notification permission. */
  async getPermission(): Promise<PushPermission> {
    if (!isPushSupported()) return 'unsupported';
    return mapPushPermission(await Notifications.getPermissionsAsync());
  }

  /**
   * Ask for the notification permission, creating the Android channel first
   * (Android 13+ shows no prompt without one).
   *
   * @returns The resulting permission.
   * @throws {PushUnsupportedError} Off Android/iOS.
   */
  async requestPermission(): Promise<PushPermission> {
    if (!isPushSupported()) throw new PushUnsupportedError();
    if (Platform.OS === 'android') {
      const channel = this.config.androidChannel ?? {};
      await Notifications.setNotificationChannelAsync(channel.id ?? 'default', {
        name: channel.name ?? 'Default',
        importance: channel.importance ?? AndroidImportance.DEFAULT,
      });
    }
    return mapPushPermission(await Notifications.requestPermissionsAsync());
  }

  /** The token registered by this client, if any. */
  async getSubscription(): Promise<PushToken | null> {
    return this.token;
  }

  /** Whether permission is granted and a token was registered in this run. */
  async isSubscribed(): Promise<boolean> {
    if (!isPushSupported() || this.token === null) return false;
    return (await this.getPermission()) === 'granted';
  }

  /**
   * Request permission, obtain the token and hand it to `onSubscribe`.
   *
   * @returns The token.
   * @throws {PushUnsupportedError} Off Android/iOS.
   * @throws {PushPermissionDeniedError} When the user refuses.
   */
  async subscribe(): Promise<PushToken> {
    const permission = await this.requestPermission();
    if (permission !== 'granted') throw new PushPermissionDeniedError();
    const raw =
      this.config.tokenType === 'device'
        ? await Notifications.getDevicePushTokenAsync()
        : await Notifications.getExpoPushTokenAsync(
            this.config.projectId ? { projectId: this.config.projectId } : undefined
          );
    const token: PushToken = { type: String(raw.type), data: String(raw.data) };
    await this.config.onSubscribe(token);
    this.token = token;
    return token;
  }

  /**
   * `onUnsubscribe` first, then unregister the device — always, even when the
   * backend call failed, so the next user of the device does not keep receiving
   * this account's notifications.
   *
   * @returns `true` when a token was released, `false` when there was none.
   * @throws {PushUnsubscribeError} After unregistering, when `onUnsubscribe` failed.
   */
  async unsubscribe(): Promise<boolean> {
    const token = this.token;
    if (!token) return false;
    let backendError: { cause: unknown } | null = null;
    if (this.config.onUnsubscribe) {
      try {
        await this.config.onUnsubscribe(token);
      } catch (cause) {
        backendError = { cause };
      }
    }
    let released = true;
    try {
      await Notifications.unregisterForNotificationsAsync();
    } catch (deviceError) {
      released = false;
      if (!backendError) throw deviceError;
    }
    this.token = null;
    if (backendError) throw new PushUnsubscribeError(token, released, backendError.cause);
    return true;
  }
}
