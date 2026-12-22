import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useLatestRef } from './useLatestRef';

/** One entry in the inbox. Same shape as the web SDK `NotificationItem`. */
export type NotificationItem = {
  /** Stable id. Re-adding an existing id updates that entry instead of duplicating it. */
  id: string;
  title: string;
  /** Body text. Optional: a title-only notification is a legitimate shape. */
  body?: string;
  /** Epoch milliseconds. Used for ordering and for the relative timestamp. */
  receivedAt: number;
  read?: boolean;
  /** Where activating the notification should take the user (e.g. an Expo Router href). */
  url?: string;
  /** Free-form payload the app passes through, e.g. the entity it refers to. */
  data?: Record<string, unknown>;
};

/** Options of {@link useNotificationInbox}. Same API as the web SDK. */
export type UseNotificationInboxOptions = {
  /** Entries the inbox starts with, typically what the API returned. */
  initialItems?: readonly NotificationItem[];
  /**
   * Listen for `message` events from the service worker and add whatever
   * arrives. Default `true`. Only does something on web (react-native-web
   * with a registered service worker); Android and iOS have no service
   * worker, so there feed the inbox with `add` from an `expo-notifications`
   * listener instead.
   */
  listenToServiceWorker?: boolean;
  /** Message `type` to accept from the worker. Default `"tempest:notification"`. */
  messageType?: string;
  /** Cap on stored entries; the oldest are dropped past it. Default `100`. */
  limit?: number;
  /** Called whenever the list changes: the hook for persisting it. */
  onChange?: (items: readonly NotificationItem[]) => void;
};

/** Value returned by {@link useNotificationInbox}. */
export type UseNotificationInboxResult = {
  items: NotificationItem[];
  unreadCount: number;
  /** Add an entry, or update the existing one with the same id. */
  add: (item: NotificationItem) => void;
  markRead: (id: string) => void;
  markUnread: (id: string) => void;
  markAllRead: () => void;
  remove: (id: string) => void;
  clear: () => void;
};

type MessageListener = (event: { data: unknown }) => void;

type MessageSource = {
  addEventListener: (type: 'message', listener: MessageListener) => void;
  removeEventListener: (type: 'message', listener: MessageListener) => void;
};

/**
 * The browser's service-worker container, when there is one. React Native
 * defines a `navigator` without `serviceWorker`, so this is `undefined` on
 * Android and iOS.
 */
function serviceWorkerSource(): MessageSource | undefined {
  const nav = (globalThis as { navigator?: { serviceWorker?: MessageSource } }).navigator;
  return nav?.serviceWorker;
}

/** Coerce an unknown service-worker payload into an inbox entry. */
function toItem(payload: Record<string, unknown>): NotificationItem | null {
  const title = typeof payload.title === 'string' ? payload.title : null;
  if (!title) {
    return null;
  }
  return {
    id: typeof payload.id === 'string' ? payload.id : `sw-${String(payload.tag ?? 0)}-${title}`,
    title,
    body: typeof payload.body === 'string' ? payload.body : undefined,
    receivedAt: typeof payload.receivedAt === 'number' ? payload.receivedAt : Date.now(),
    url: typeof payload.url === 'string' ? payload.url : undefined,
    data: (payload.data as Record<string, unknown> | undefined) ?? undefined,
    read: false,
  };
}

/** Newest first, capped at `limit`. */
function sortAndCap(items: NotificationItem[], limit: number): NotificationItem[] {
  return items.sort((a, b) => b.receivedAt - a.receivedAt).slice(0, limit);
}

/**
 * Client-side inbox state for received notifications: newest first,
 * deduplicated by `id`, capped at `limit`. Pairs with `NotificationCenter`
 * for the UI. Ported from the web SDK with the same options and result.
 *
 * Persistence is left to the app: use `onChange` to write the list (e.g.
 * with `createExpoStorage`) and `initialItems` to read it back.
 *
 * `onChange` is read from the latest render, so an inline callback does not
 * change the identity of `add` / `markRead` / `remove` / ...: an effect that
 * depends on `add` runs once instead of looping.
 *
 * @example
 * const inbox = useNotificationInbox({ initialItems: saved, onChange: save });
 * <NotificationCenter items={inbox.items} onMarkRead={inbox.markRead} onDismiss={inbox.remove} />
 */
export function useNotificationInbox(
  options: UseNotificationInboxOptions = {}
): UseNotificationInboxResult {
  const {
    initialItems = [],
    listenToServiceWorker = true,
    messageType = 'tempest:notification',
    limit = 100,
    onChange,
  } = options;

  const [items, setItems] = useState<NotificationItem[]>(() =>
    sortAndCap([...initialItems], limit)
  );
  const itemsRef = useRef(items);
  const onChangeRef = useLatestRef(onChange);

  const update = useCallback((next: (current: NotificationItem[]) => NotificationItem[]) => {
    const result = next(itemsRef.current);
    if (result === itemsRef.current) {
      return;
    }
    itemsRef.current = result;
    setItems(result);
    onChangeRef.current?.(result);
  }, [onChangeRef]);

  const add = useCallback(
    (item: NotificationItem) => {
      update((current) =>
        sortAndCap([item, ...current.filter((entry) => entry.id !== item.id)], limit)
      );
    },
    [update, limit]
  );

  const setRead = useCallback(
    (id: string, read: boolean) => {
      update((current) => {
        if (!current.some((entry) => entry.id === id && Boolean(entry.read) !== read)) {
          return current;
        }
        return current.map((entry) => (entry.id === id ? { ...entry, read } : entry));
      });
    },
    [update]
  );

  const markRead = useCallback((id: string) => setRead(id, true), [setRead]);
  const markUnread = useCallback((id: string) => setRead(id, false), [setRead]);
  const markAllRead = useCallback(() => {
    update((current) => {
      if (current.every((entry) => entry.read)) {
        return current;
      }
      return current.map((entry) => (entry.read ? entry : { ...entry, read: true }));
    });
  }, [update]);
  const remove = useCallback(
    (id: string) =>
      update((current) =>
        current.some((entry) => entry.id === id)
          ? current.filter((entry) => entry.id !== id)
          : current
      ),
    [update]
  );
  const clear = useCallback(
    () => update((current) => (current.length === 0 ? current : [])),
    [update]
  );

  useEffect(() => {
    const source = listenToServiceWorker ? serviceWorkerSource() : undefined;
    if (!source) {
      return;
    }
    const handler: MessageListener = (event) => {
      const payload = event.data as Record<string, unknown> | null;
      if (!payload || payload.type !== messageType) {
        return;
      }
      const raw = (payload.notification ?? payload.payload ?? payload) as Record<string, unknown>;
      const item = toItem(raw);
      if (item) {
        add(item);
      }
    };
    source.addEventListener('message', handler);
    return () => source.removeEventListener('message', handler);
  }, [listenToServiceWorker, messageType, add]);

  const unreadCount = useMemo(() => items.filter((item) => !item.read).length, [items]);

  return { items, unreadCount, add, markRead, markUnread, markAllRead, remove, clear };
}
