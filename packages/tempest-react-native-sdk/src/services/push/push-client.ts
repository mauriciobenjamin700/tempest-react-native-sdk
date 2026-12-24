import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { Platform } from 'react-native';

import { askThroughGate } from '../permissions/gate';
import type { PermissionPromptGate } from '../permissions/promptTypes';
import { createExpoStorage } from '../../storage/expoStorage';
import { PUSH_ERROR_MESSAGES } from '../i18n/messages/pushErrors';
import { type StorageAdapter } from '../../storage/types';

import { isPushSupported } from './utils';

const PUSH_SUBSCRIBED_KEY = '@tempest/push-subscribed';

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

/** Options of {@link ExpoPushClient.requestPermission} and {@link ExpoPushClient.subscribe}. */
export interface PushPermissionRequestOptions {
  /**
   * Native addition: show the styled pre-permission prompt first (the `ask`
   * of `usePermissionPrompt`, alone or with prompt options). The system
   * dialog runs only after "Permitir"; "Agora não" resolves `"default"`
   * without asking the system. Omitted: the system dialog directly.
   */
  prompt?: PermissionPromptGate;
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
  /**
   * Native addition: where the durable "subscribed" flag lives. Default
   * `createExpoStorage()` (AsyncStorage). Pass a stable adapter.
   */
  storage?: StorageAdapter;
  /** Native addition: key of that flag. Default `"@tempest/push-subscribed"`. */
  storageKey?: string;
}

/**
 * Stable `code` of the push client errors, to localize them: the message is
 * the pt-BR text; `tempest.push.<code>` holds it in pt-BR and English in
 * `TEMPEST_MESSAGES`. Native addition.
 */
export type PushErrorCode = 'unsupported' | 'permissionDenied' | 'tokenUnavailable' | 'unsubscribeFailed';

const PUSH_ERROR_TEXT = PUSH_ERROR_MESSAGES['pt-BR'];

/** Thrown when push is not available on this platform. */
export class PushUnsupportedError extends Error {
  /** Stable code: `tempest.push.unsupported` in the catalog. */
  readonly code: PushErrorCode = 'unsupported';

  constructor() {
    super(PUSH_ERROR_TEXT['tempest.push.unsupported']);
    this.name = 'PushUnsupportedError';
  }
}

/** Thrown when the user refuses the notification permission. */
export class PushPermissionDeniedError extends Error {
  /** Stable code: `tempest.push.permissionDenied` in the catalog. */
  readonly code: PushErrorCode = 'permissionDenied';

  constructor() {
    super(PUSH_ERROR_TEXT['tempest.push.permissionDenied']);
    this.name = 'PushPermissionDeniedError';
  }
}

/**
 * Thrown by {@link ExpoPushClient.subscribe} when the OS or Expo's push
 * service cannot hand out a token: Expo Go on Android (SDK 53+), an iOS
 * simulator, a build without an EAS `projectId`, missing FCM/APNs
 * credentials, or no network. The original failure is on `cause`.
 */
export class PushTokenUnavailableError extends Error {
  /** Which token was requested: `"expo"` or `"device"`. */
  readonly tokenType: 'expo' | 'device';
  /** Stable code: `tempest.push.tokenUnavailable` in the catalog. */
  readonly code: PushErrorCode = 'tokenUnavailable';

  /**
   * @param tokenType - Which token was requested.
   * @param cause - What `getExpoPushTokenAsync` / `getDevicePushTokenAsync` threw.
   */
  constructor(tokenType: 'expo' | 'device', cause: unknown) {
    super(PUSH_ERROR_TEXT['tempest.push.tokenUnavailable'], { cause });
    this.name = 'PushTokenUnavailableError';
    this.tokenType = tokenType;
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
  /** Stable code: `tempest.push.unsubscribeFailed` in the catalog. */
  readonly code: PushErrorCode = 'unsubscribeFailed';

  /**
   * @param token - The token whose backend delete failed.
   * @param deviceUnsubscribed - Whether the device was unregistered.
   * @param cause - What `onUnsubscribe` threw.
   */
  constructor(token: PushToken, deviceUnsubscribed: boolean, cause: unknown) {
    super(PUSH_ERROR_TEXT['tempest.push.unsubscribeFailed'], { cause });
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
 * flag, and asking it for a token (`getExpoPushTokenAsync` /
 * `getDevicePushTokenAsync`) re-registers the device for remote push. So the
 * client keeps its own durable flag in `storage`: `subscribe` sets it,
 * `unsubscribe` clears it, and `getSubscription` / `isSubscribed` only fetch
 * the token again after a cold start when the flag is set. Like the web
 * `pushManager.getSubscription()`, reading the state therefore never creates
 * a subscription — neither after an explicit `unsubscribe` nor on a device
 * that granted permission only for local notifications. `unsubscribe` still
 * fetches the token without the flag, so a logout always releases the device.
 */
export class ExpoPushClient {
  private readonly config: PushClientConfig;
  private readonly storage: StorageAdapter;
  private readonly storageKey: string;
  private token: PushToken | null = null;

  constructor(config: PushClientConfig) {
    this.config = config;
    this.storage = config.storage ?? createExpoStorage();
    this.storageKey = config.storageKey ?? PUSH_SUBSCRIBED_KEY;
  }

  private async wasSubscribed(): Promise<boolean> {
    try {
      return (await this.storage.getItem(this.storageKey)) === '1';
    } catch {
      return false;
    }
  }

  private async markSubscribed(subscribed: boolean): Promise<void> {
    try {
      if (subscribed) await this.storage.setItem(this.storageKey, '1');
      else await this.storage.removeItem(this.storageKey);
    } catch (error) {
      console.warn('[tempest/push] could not persist the subscription flag', error);
    }
  }

  private async recoverToken(): Promise<PushToken | null> {
    if (this.token) return this.token;
    if (!isPushSupported()) return null;
    if ((await this.getPermission()) !== 'granted') return null;
    try {
      this.token = await this.fetchToken();
    } catch {
      return null;
    }
    return this.token;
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
   * @param options `prompt` shows the pre-permission prompt before the system dialog.
   * @returns The resulting permission.
   * @throws {PushUnsupportedError} Off Android/iOS.
   */
  async requestPermission(options: PushPermissionRequestOptions = {}): Promise<PushPermission> {
    if (!isPushSupported()) throw new PushUnsupportedError();
    if (options.prompt) {
      await askThroughGate(options.prompt, 'notifications', {
        get: () => Notifications.getPermissionsAsync(),
        request: () => this.requestSystemPermission(),
      });
      return this.getPermission();
    }
    return mapPushPermission(await this.requestSystemPermission());
  }

  private async requestSystemPermission(): Promise<Notifications.NotificationPermissionsStatus> {
    if (Platform.OS === 'android') {
      const channel = this.config.androidChannel ?? {};
      await Notifications.setNotificationChannelAsync(channel.id ?? 'default', {
        name: channel.name ?? 'Default',
        importance: channel.importance ?? AndroidImportance.DEFAULT,
      });
    }
    return Notifications.requestPermissionsAsync();
  }

  private async fetchToken(): Promise<PushToken> {
    const raw =
      this.config.tokenType === 'device'
        ? await Notifications.getDevicePushTokenAsync()
        : await Notifications.getExpoPushTokenAsync(
            this.config.projectId ? { projectId: this.config.projectId } : undefined
          );
    return { type: String(raw.type), data: String(raw.data) };
  }

  /**
   * The device token: the one in memory, or — when this run has none (cold
   * start), the durable flag says the device subscribed and permission is
   * granted — the token fetched again from the OS. Never registers a device
   * that is not subscribed.
   *
   * @returns The token, or `null` off Android/iOS, when not subscribed,
   *   without permission, or when the OS cannot hand one out.
   */
  async getSubscription(): Promise<PushToken | null> {
    if (this.token) return this.token;
    if (!isPushSupported()) return null;
    if (!(await this.wasSubscribed())) return null;
    return this.recoverToken();
  }

  /** Whether permission is granted and the device has a push token. */
  async isSubscribed(): Promise<boolean> {
    if (!isPushSupported()) return false;
    if ((await this.getPermission()) !== 'granted') return false;
    return (await this.getSubscription()) !== null;
  }

  /**
   * Request permission, obtain the token and hand it to `onSubscribe`.
   *
   * Asking for the token registers the device for remote push, so when
   * `onSubscribe` fails on a device that was not subscribed before this call,
   * the registration is rolled back (`unregisterForNotificationsAsync`, best
   * effort) and the durable flag is cleared: the device does not keep
   * receiving push the backend does not know about, and the client reports not
   * subscribed. A device that was already subscribed (token in memory or the
   * durable flag set — the re-subscribe on launch that refreshes the token)
   * keeps its registration and flag when `onSubscribe` fails, so a transient
   * backend error does not silently unsubscribe it.
   *
   * @param options `prompt` shows the pre-permission prompt before the system dialog;
   *   "Agora não" rejects with {@link PushPermissionDeniedError} like a refusal.
   * @returns The token.
   * @throws {PushUnsupportedError} Off Android/iOS.
   * @throws {PushPermissionDeniedError} When the user refuses.
   * @throws {PushTokenUnavailableError} When no token can be obtained.
   * @throws The error of `onSubscribe`, unchanged, after the rollback (if any).
   */
  async subscribe(options: PushPermissionRequestOptions = {}): Promise<PushToken> {
    const permission = await this.requestPermission(options);
    if (permission !== 'granted') throw new PushPermissionDeniedError();
    let token: PushToken;
    try {
      token = await this.fetchToken();
    } catch (cause) {
      throw new PushTokenUnavailableError(this.config.tokenType ?? 'expo', cause);
    }
    const wasSubscribed = this.token !== null || (await this.wasSubscribed());
    try {
      await this.config.onSubscribe(token);
    } catch (error) {
      if (!wasSubscribed) await this.rollbackRegistration();
      throw error;
    }
    this.token = token;
    await this.markSubscribed(true);
    return token;
  }

  /**
   * Undo the device registration a failed `subscribe` left behind. A failure
   * to unregister is only logged, so the caller still sees the original
   * `onSubscribe` error.
   */
  private async rollbackRegistration(): Promise<void> {
    this.token = null;
    try {
      await Notifications.unregisterForNotificationsAsync();
    } catch (error) {
      console.warn('[tempest/push] could not roll back the device registration', error);
    }
    await this.markSubscribed(false);
  }

  /**
   * `onUnsubscribe` first, then unregister the device — always, even when the
   * backend call failed, so the next user of the device does not keep receiving
   * this account's notifications.
   *
   * The token is fetched again when this run has none, even without the
   * durable flag, so a logout after a cold start still releases the device.
   * The flag is cleared once the device is released.
   *
   * @returns `true` when a token was released, `false` when there was none.
   * @throws {PushUnsubscribeError} After unregistering, when `onUnsubscribe` failed.
   */
  async unsubscribe(): Promise<boolean> {
    const token = await this.recoverToken();
    if (!token) {
      await this.markSubscribed(false);
      return false;
    }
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
    if (released) await this.markSubscribed(false);
    if (backendError) throw new PushUnsubscribeError(token, released, backendError.cause);
    return true;
  }
}
