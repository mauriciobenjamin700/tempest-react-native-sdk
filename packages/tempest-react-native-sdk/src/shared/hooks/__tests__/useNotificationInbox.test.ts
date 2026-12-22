import { act, renderHook } from '@testing-library/react-native';
import { StrictMode, useEffect } from 'react';

import { type NotificationItem, useNotificationInbox } from '../useNotificationInbox';

const older: NotificationItem = { id: 'a', title: 'Antiga', receivedAt: 1_000 };
const newer: NotificationItem = { id: 'b', title: 'Nova', receivedAt: 2_000, read: true };

type Listener = (event: { data: unknown }) => void;

describe('useNotificationInbox', () => {
  it('calls the latest onChange from an effect declared before the inbox in the same commit', async () => {
    const calls: string[] = [];
    const holder: { add?: (item: NotificationItem) => void } = {};
    const { rerender } = await renderHook(
      ({ tag }: { tag: string }) => {
        useEffect(() => {
          if (tag === 'second') holder.add?.(older);
        }, [tag]);
        const inbox = useNotificationInbox({ onChange: () => calls.push(tag) });
        holder.add = inbox.add;
        return inbox;
      },
      { initialProps: { tag: 'first' } }
    );
    await act(async () => rerender({ tag: 'second' }));
    expect(calls).toEqual(['second']);
  });

  it('keeps the actions stable with an inline onChange and calls the latest one', async () => {
    const calls: string[] = [];
    const { result, rerender } = await renderHook(
      ({ tag }: { tag: string }) =>
        useNotificationInbox({ onChange: (items) => calls.push(`${tag}:${items.length}`) }),
      { initialProps: { tag: 'first' } }
    );
    const { add, markRead, markUnread, markAllRead, remove, clear } = result.current;
    await rerender({ tag: 'second' });
    expect(result.current.add).toBe(add);
    expect(result.current.markRead).toBe(markRead);
    expect(result.current.markUnread).toBe(markUnread);
    expect(result.current.markAllRead).toBe(markAllRead);
    expect(result.current.remove).toBe(remove);
    expect(result.current.clear).toBe(clear);
    await act(async () => result.current.add(older));
    expect(calls).toEqual(['second:1']);
  });

  it('does not loop when an effect depends on add with an inline onChange', async () => {
    let renders = 0;
    const { result } = await renderHook(() => {
      renders += 1;
      const inbox = useNotificationInbox({ onChange: () => undefined });
      const { add } = inbox;
      useEffect(() => {
        add(older);
      }, [add]);
      return inbox;
    });
    expect(result.current.items).toHaveLength(1);
    expect(renders).toBeLessThan(5);
  });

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

  it('calls onChange once per add inside StrictMode', async () => {
    const onChange = jest.fn();
    const { result } = await renderHook(() => useNotificationInbox({ onChange }), {
      wrapper: StrictMode,
    });
    await act(async () => result.current.add(older));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith([older]);
  });

  it('calls onChange twice for two adds in the same act with both items on the second call', async () => {
    const onChange = jest.fn();
    const { result } = await renderHook(() => useNotificationInbox({ onChange }));
    await act(async () => {
      result.current.add(older);
      result.current.add(newer);
    });
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenNthCalledWith(1, [older]);
    expect(onChange).toHaveBeenNthCalledWith(2, [newer, older]);
  });

  it('skips onChange and preserves items reference on no-op mutations', async () => {
    const onChange = jest.fn();
    const { result } = await renderHook(() =>
      useNotificationInbox({ initialItems: [newer], onChange })
    );
    const initialRef = result.current.items;

    await act(async () => {
      result.current.markRead('missing');
      result.current.markRead('b');
      result.current.remove('missing');
      result.current.markAllRead();
    });
    expect(onChange).not.toHaveBeenCalled();
    expect(result.current.items).toBe(initialRef);

    await act(async () => result.current.clear());
    expect(onChange).toHaveBeenCalledTimes(1);
    const emptyRef = result.current.items;

    await act(async () => result.current.clear());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(result.current.items).toBe(emptyRef);
  });
});
