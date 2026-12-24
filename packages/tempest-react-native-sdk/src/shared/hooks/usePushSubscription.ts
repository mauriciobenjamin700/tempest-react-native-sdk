import { useCallback, useEffect, useRef, useState } from 'react';

import {
  addPushNotificationListener,
  addPushResponseListener,
  getInitialPushResponse,
  type PushNotification,
  type PushNotificationResponse,
} from '../../services/push/listeners';
import {
  ExpoPushClient,
  PushUnsubscribeError,
  type PushClientConfig,
  type PushPermission,
  type PushToken,
} from '../../services/push/push-client';
import { isPushSupported } from '../../services/push/utils';
import { gateFromSetting } from '../../services/permissions/gate';
import type { PermissionPromptSetting } from '../../services/permissions/promptTypes';
import { useOptionalPermissionAsk } from '../components/PermissionPrompt/useOptionalPermissionAsk';

/** Options of {@link UsePushSubscriptionResult.subscribe}. */
export interface PushSubscribeOptions {
  /**
   * Native addition: show the styled pre-permission prompt before the system
   * dialog (`true` or prompt options). Needs a `ModalsProvider`; "Agora não"
   * lands on `error` as a `PushPermissionDeniedError` without asking the system.
   */
  prompt?: PermissionPromptSetting;
}

/** What {@link usePushSubscription} returns. */
export interface UsePushSubscriptionResult {
  /** True on Android and iOS. */
  supported: boolean;
  /** Current permission, or `"unsupported"`. */
  permission: PushPermission;
  /** True when a token is registered on this device. */
  subscribed: boolean;
  /** True while a subscribe/unsubscribe call is in flight. */
  loading: boolean;
  /** Last error thrown by subscribe/unsubscribe, if any. */
  error: Error | null;
  /** Native addition: the registered token, or `null`. */
  token: PushToken | null;
  /**
   * Ask permission, register the device and call `onSubscribe`. Never
   * rejects: a failure lands on `error` (and `subscribed` stays `false`), so
   * `onPress={() => void push.subscribe()}` is safe. Pass `{ prompt: true }`
   * to show the pre-permission prompt first.
   */
  subscribe: (options?: PushSubscribeOptions) => Promise<void>;
  /**
   * Call `onUnsubscribe` and release the device. Never rejects: a failure
   * lands on `error`; `subscribed` turns `false` whenever the device was
   * released, even when the backend delete failed (`PushUnsubscribeError`).
   */
  unsubscribe: () => Promise<void>;
  /** Re-read the permission and subscription state. */
  refresh: () => Promise<void>;
}

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

/**
 * React hook around {@link ExpoPushClient}: tracks permission, token and
 * loading state and exposes `subscribe`/`unsubscribe`, with the same result
 * shape as the web SDK's `usePushSubscription` (plus `token`). The config takes
 * `onSubscribe(token)` instead of a VAPID key; callbacks are read from the
 * latest render. On mount it restores `subscribed`/`token` from the OS when the
 * client's durable flag says this device subscribed and the permission is
 * still granted; it never registers a device that did not subscribe (or
 * unsubscribed). `unsubscribe` releases the device even without the flag.
 *
 * Error contract: `subscribe` and `unsubscribe` resolve once settled and never
 * reject — the failure is exposed on `error`, the state the UI renders, like
 * `useMutation().mutate`. Use {@link ExpoPushClient} directly when the caller
 * needs the rejection.
 *
 * @param config - Backend callbacks and token options.
 * @returns Push state and actions.
 */
export function usePushSubscription(config: PushClientConfig): UsePushSubscriptionResult {
  const ask = useOptionalPermissionAsk();
  const configRef = useRef<PushClientConfig>(config);
  useEffect(() => {
    configRef.current = config;
  });
  const { tokenType, projectId, storage, storageKey } = config;
  const channelKey = JSON.stringify(config.androidChannel ?? null);
  const clientRef = useRef<ExpoPushClient | null>(null);
  const [supported] = useState<boolean>(() => isPushSupported());
  const [permission, setPermission] = useState<PushPermission>(supported ? 'default' : 'unsupported');
  const [token, setToken] = useState<PushToken | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  const getClient = useCallback((): ExpoPushClient => {
    if (!clientRef.current) {
      clientRef.current = new ExpoPushClient({
        tokenType,
        projectId,
        androidChannel: JSON.parse(channelKey) ?? undefined,
        storage,
        storageKey,
        onSubscribe: (next) => configRef.current.onSubscribe(next),
        onUnsubscribe: (next) => configRef.current.onUnsubscribe?.(next),
      });
    }
    return clientRef.current;
  }, [tokenType, projectId, channelKey, storage, storageKey]);

  const refresh = useCallback(async () => {
    if (!supported) return;
    try {
      const client = getClient();
      const nextPermission = await client.getPermission();
      const active = await client.isSubscribed();
      const nextToken = active ? await client.getSubscription() : null;
      setPermission(nextPermission);
      setToken(nextToken);
    } catch (err) {
      setError(toError(err));
    }
  }, [getClient, supported]);

  useEffect(() => {
    clientRef.current = null;
    let cancelled = false;
    if (!supported) return;
    const client = getClient();
    (async () => {
      const nextPermission = await client.getPermission();
      if (cancelled) return;
      setPermission(nextPermission);
      const nextToken = nextPermission === 'granted' ? await client.getSubscription() : null;
      if (!cancelled) setToken(nextToken);
    })().catch((err: unknown) => {
      if (!cancelled) setError(toError(err));
    });
    return () => {
      cancelled = true;
    };
  }, [getClient, supported]);

  const subscribe = useCallback(async (options: PushSubscribeOptions = {}) => {
    if (!supported) return;
    const client = getClient();
    setLoading(true);
    setError(null);
    try {
      const prompt = gateFromSetting(options.prompt, ask, 'usePushSubscription') ?? undefined;
      setToken(await client.subscribe({ prompt }));
    } catch (err) {
      setError(toError(err));
    } finally {
      setPermission(await client.getPermission().catch(() => 'denied' as const));
      setLoading(false);
    }
  }, [ask, getClient, supported]);

  const unsubscribe = useCallback(async () => {
    if (!supported) return;
    const client = getClient();
    setLoading(true);
    setError(null);
    try {
      await client.unsubscribe();
      setToken(null);
    } catch (err) {
      if (err instanceof PushUnsubscribeError && err.deviceUnsubscribed) setToken(null);
      setError(toError(err));
    } finally {
      setLoading(false);
    }
  }, [getClient, supported]);

  return {
    supported,
    permission,
    subscribed: token !== null,
    loading,
    error,
    token,
    subscribe,
    unsubscribe,
    refresh,
  };
}

/** Options of {@link usePushNotificationListeners}. */
export interface UsePushNotificationListenersOptions {
  /** Called for each notification received while the app runs. */
  onNotification?: (notification: PushNotification) => void;
  /** Called when the user taps a notification. */
  onResponse?: (response: PushNotificationResponse) => void;
  /**
   * Also hand `onResponse` the tap that opened the app (read with
   * `getInitialPushResponse({ clear: true })` on mount), so a cold start
   * routes like a tap with the app open. Read once at mount; the stored
   * response is cleared so a remount does not deliver it again, and a
   * listener event for the same tap is not delivered twice. Default `false`.
   */
  includeInitialResponse?: boolean;
}

/**
 * Identity of a tap: the notification plus the action chosen on it.
 *
 * @param response - The response.
 * @returns A key two deliveries of the same tap share.
 */
function responseKey(response: PushNotificationResponse): string {
  return `${response.notification.request.identifier}|${response.actionIdentifier}`;
}

/**
 * Listen to received notifications and taps for the lifetime of a component.
 * Native-only addition (the web SDK handles messages in the service worker).
 * Callbacks are read from the latest render.
 *
 * @param options - The two listeners.
 */
export function usePushNotificationListeners(options: UsePushNotificationListenersOptions): void {
  const ref = useRef<UsePushNotificationListenersOptions>(options);
  useEffect(() => {
    ref.current = options;
  });
  useEffect(() => {
    let active = true;
    let initialPending = ref.current.includeInitialResponse === true;
    let initialKey: string | null = null;
    const heardWhilePending = new Set<string>();
    const removeReceived = addPushNotificationListener((notification) =>
      ref.current.onNotification?.(notification)
    );
    const removeResponse = addPushResponseListener((response) => {
      if (initialPending || initialKey !== null) {
        const key = responseKey(response);
        if (key === initialKey) return;
        if (initialPending) heardWhilePending.add(key);
      }
      ref.current.onResponse?.(response);
    });
    if (initialPending) {
      void getInitialPushResponse({ clear: true }).then((response) => {
        initialPending = false;
        if (!active || response === null) return;
        initialKey = responseKey(response);
        if (heardWhilePending.has(initialKey)) return;
        ref.current.onResponse?.(response);
      });
    }
    return () => {
      active = false;
      removeReceived();
      removeResponse();
    };
  }, []);
}
