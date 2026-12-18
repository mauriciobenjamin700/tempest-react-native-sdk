import { act, renderHook } from '@testing-library/react-native';
import { fetch } from 'expo/fetch';

import { useEventStream } from '../useEventStream';
import { useTicketEventStream } from '../useTicketEventStream';

jest.mock('expo/fetch', () => ({ fetch: jest.fn() }));

const fetchMock = fetch as unknown as jest.Mock;
const encoder = new TextEncoder();

function streamOf(...chunks: string[]) {
  const queue = chunks.map((text) => ({ done: false, value: encoder.encode(text) }));
  return {
    ok: true,
    status: 200,
    body: {
      getReader: () => ({
        read: () =>
          queue.length > 0 ? Promise.resolve(queue.shift()) : new Promise(() => undefined),
        cancel: () => Promise.resolve(),
      }),
    },
  };
}

beforeEach(() => {
  fetchMock.mockReset();
});

describe('useEventStream', () => {
  it('opens, exposes the last message and clears it when the session changes', async () => {
    fetchMock.mockResolvedValue(streamOf('data: {"n":1}\n\n'));
    const onMessage = jest.fn();
    const { result, rerender, unmount } = await renderHook(
      ({ session }: { session: string }) =>
        useEventStream<{ n: number }>('https://x/s', { sessionKey: session, onMessage }),
      { initialProps: { session: 'ana' } }
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(result.current.status).toBe('open');
    expect(result.current.lastMessage?.data).toEqual({ n: 1 });
    expect(onMessage).toHaveBeenCalledTimes(1);
    fetchMock.mockResolvedValue(streamOf());
    await rerender({ session: 'bia' });
    expect(result.current.lastMessage).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await unmount();
  });

  it('stays idle while disabled', async () => {
    const { result } = await renderHook(() => useEventStream('https://x/s', { enabled: false }));
    expect(result.current.status).toBe('idle');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('useTicketEventStream', () => {
  it('requests a ticket before opening the stream', async () => {
    fetchMock.mockResolvedValue(streamOf());
    const post = jest.fn().mockResolvedValue({ ticket: 't1', expires_in: 30 });
    const { unmount } = await renderHook(() =>
      useTicketEventStream({ client: { post }, baseURL: 'https://api' })
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(post).toHaveBeenCalledWith('/sse/ticket');
    expect(fetchMock.mock.calls[0][0]).toBe('https://api/sse/stream?ticket=t1');
    await unmount();
  });
});
