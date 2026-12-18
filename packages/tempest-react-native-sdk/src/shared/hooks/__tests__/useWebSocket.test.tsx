import { act, renderHook } from '@testing-library/react-native';

import { useWebSocket } from '../useWebSocket';

jest.mock('expo-network', () => ({
  addNetworkStateListener: jest.fn(() => ({ remove: jest.fn() })),
  getNetworkStateAsync: jest.fn(() => Promise.resolve({ isConnected: true })),
}));

class FakeSocket {
  static instances: FakeSocket[] = [];
  readyState = 0;
  sent: unknown[] = [];
  onopen: ((event: unknown) => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: ((event: unknown) => void) | null = null;
  onclose: ((event: { code: number; wasClean: boolean }) => void) | null = null;

  constructor(public url: string) {
    FakeSocket.instances.push(this);
  }

  send(payload: unknown): void {
    this.sent.push(payload);
  }

  close(): void {
    this.readyState = 3;
  }
}

const last = (): FakeSocket => FakeSocket.instances[FakeSocket.instances.length - 1];

beforeEach(() => {
  FakeSocket.instances = [];
  (globalThis as { WebSocket: unknown }).WebSocket = FakeSocket;
});

describe('useWebSocket', () => {
  it('exposes status, the last frame and a working send', async () => {
    const onMessage = jest.fn();
    const { result, unmount } = await renderHook(() =>
      useWebSocket<{ n: number }>('wss://x/ws', { onMessage })
    );
    expect(result.current.status).toBe('connecting');
    await act(async () => {
      last().readyState = 1;
      last().onopen?.({});
    });
    expect(result.current.status).toBe('open');
    await act(async () => {
      last().onmessage?.({ data: '{"n":3}' });
    });
    expect(result.current.lastMessage?.data).toEqual({ n: 3 });
    expect(onMessage).toHaveBeenCalledTimes(1);
    expect(result.current.send('hi')).toBe(true);
    expect(last().sent).toEqual(['hi']);
    await unmount();
    expect(last().readyState).toBe(3);
  });

  it('stays idle and opens nothing while disabled', async () => {
    const { result } = await renderHook(() => useWebSocket('wss://x/ws', { enabled: false }));
    expect(result.current.status).toBe('idle');
    expect(FakeSocket.instances).toHaveLength(0);
    expect(result.current.send('x')).toBe(false);
  });
});
