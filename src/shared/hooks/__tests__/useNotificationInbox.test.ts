import { act, renderHook } from '@testing-library/react-native';

import { type NotificationItem, useNotificationInbox } from '../useNotificationInbox';

const older: NotificationItem = { id: 'a', title: 'Antiga', receivedAt: 1_000 };
const newer: NotificationItem = { id: 'b', title: 'Nova', receivedAt: 2_000, read: true };

type Listener = (event: { data: unknown }) => void;

describe('useNotificationInbox', () => {
  it('sorts initial items newest first and counts unread', async () => {
    const { result } = await renderHook(() =>
      useNotificationInbox({ initialItems: [older, newer] })
    );
    expect(result.current.items.map((item) => item.id)).toEqual(['b', 'a']);
    expect(result.current.unreadCount).toBe(1);
  });

  it('adds, dedupes by id, caps at limit and reports changes', async () => {
    const onChange = jest.fn();
    const { result } = await renderHook(() =>
      useNotificationInbox({ initialItems: [older], limit: 2, onChange })
    );
    await act(async () => result.current.add({ id: 'c', title: 'C', receivedAt: 3_000 }));
    await act(async () => result.current.add({ id: 'a', title: 'A2', receivedAt: 4_000 }));
    expect(result.current.items.map((item) => item.title)).toEqual(['A2', 'C']);
    await act(async () => result.current.add({ id: 'd', title: 'D', receivedAt: 500 }));
    expect(result.current.items.map((item) => item.id)).toEqual(['a', 'c']);
    expect(onChange).toHaveBeenLastCalledWith(result.current.items);
  });

  it('marks read/unread, marks all, removes and clears', async () => {
    const { result } = await renderHook(() =>
      useNotificationInbox({ initialItems: [older, { ...newer, read: false }] })
    );
    await act(async () => result.current.markRead('a'));
    expect(result.current.unreadCount).toBe(1);
    await act(async () => result.current.markUnread('a'));
    expect(result.current.unreadCount).toBe(2);
    await act(async () => result.current.markAllRead());
    expect(result.current.unreadCount).toBe(0);
    await act(async () => result.current.remove('a'));
    expect(result.current.items.map((item) => item.id)).toEqual(['b']);
    await act(async () => result.current.clear());
    expect(result.current.items).toEqual([]);
  });

  it('adds typed service-worker messages on web and ignores others', async () => {
    let listener: Listener | undefined;
    const serviceWorker = {
      addEventListener: jest.fn((_type: string, next: Listener) => {
        listener = next;
      }),
      removeEventListener: jest.fn(),
    };
    const nav = globalThis.navigator as unknown as Record<string, unknown>;
    nav.serviceWorker = serviceWorker;
    const { result, unmount } = await renderHook(() => useNotificationInbox());

    await act(async () => {
      listener?.({ data: { type: 'sync-progress', title: 'x' } });
      listener?.({
        data: { type: 'tempest:notification', notification: { id: 'p', title: 'Push', receivedAt: 9 } },
      });
    });
    expect(result.current.items).toEqual([
      expect.objectContaining({ id: 'p', title: 'Push', read: false }),
    ]);

    await unmount();
    expect(serviceWorker.removeEventListener).toHaveBeenCalledWith('message', listener);
    delete nav.serviceWorker;
  });

  it('does nothing without a service worker (Android / iOS)', async () => {
    const { result } = await renderHook(() => useNotificationInbox());
    expect(result.current.items).toEqual([]);
  });
});
