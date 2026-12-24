import * as Network from 'expo-network';

import { createWebSocket } from '../createWebSocket';
import { WebSocketOpenError } from '../errors';
import { HEARTBEAT_CLOSE_CODE, isRejectionCloseCode , backoffDelay, shouldRetryClose } from '../resilience';
import { resetFrameWarnings } from '../jsonFrame';

jest.mock('expo-network', () => ({
  addNetworkStateListener: jest.fn(() => ({ remove: jest.fn() })),
  getNetworkStateAsync: jest.fn(() => Promise.resolve({ isConnected: true })),
}));

class FakeSocket {
  static instances: FakeSocket[] = [];
  readyState = 0;
  sent: unknown[] = [];
  closedWith: [number | undefined, string | undefined] | null = null;
  onopen: ((event: unknown) => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: ((event: unknown) => void) | null = null;
  onclose: ((event: { code: number; wasClean: boolean }) => void) | null = null;

  constructor(
    public url: string,
    public protocols?: string | string[]
  ) {
    FakeSocket.instances.push(this);
  }

  send(payload: unknown): void {
    this.sent.push(payload);
  }

  close(code?: number, reason?: string): void {
    this.closedWith = [code, reason];
    this.readyState = 3;
  }

  open(): void {
    this.readyState = 1;
    this.onopen?.({ type: 'open' });
  }

  receive(data: string): void {
    this.onmessage?.({ data });
  }

  drop(code = 1006, wasClean = false): void {
    this.readyState = 3;
    this.onclose?.({ code, wasClean });
  }
}

const last = (): FakeSocket => FakeSocket.instances[FakeSocket.instances.length - 1];

beforeEach(() => {
  jest.useFakeTimers();
  FakeSocket.instances = [];
  resetFrameWarnings();
  (globalThis as { WebSocket: unknown }).WebSocket = FakeSocket;
});

afterEach(() => {
  jest.useRealTimers();
});

describe('resilience helpers', () => {
  it('treats 4400-4499 as rejection except the heartbeat timeout', () => {
    expect(isRejectionCloseCode(4401)).toBe(true);
    expect(isRejectionCloseCode(HEARTBEAT_CLOSE_CODE)).toBe(false);
    expect(isRejectionCloseCode(1006)).toBe(false);
  });

  it('retries unclean closes and the temporary clean codes only', () => {
    expect(shouldRetryClose(1006, false)).toBe(true);
    expect(shouldRetryClose(1006, undefined)).toBe(true);
    expect(shouldRetryClose(1000, true)).toBe(false);
    expect(shouldRetryClose(1012, true)).toBe(true);
    expect(shouldRetryClose(4408, true)).toBe(true);
  });

  it('doubles the delay, caps it and adds bounded jitter', () => {
    const shape = { initialBackoff: 1000, maxBackoff: 5000, jitter: 0 };
    expect(backoffDelay(0, shape)).toBe(1000);
    expect(backoffDelay(2, shape)).toBe(4000);
    expect(backoffDelay(5, shape)).toBe(5000);
    expect(backoffDelay(0, { ...shape, jitter: 0.5 }, () => 1)).toBe(1500);
  });
});

describe('createWebSocket', () => {
  it('opens, decodes JSON and answers the server ping with a pong', async () => {
    const onMessage = jest.fn();
    const statuses: string[] = [];
    const socket = createWebSocket<{ type: string }>('wss://x/ws', {
      protocols: ['v1'],
      onMessage,
      onStatusChange: (status) => statuses.push(status),
    });
    expect(last().protocols).toEqual(['v1']);
    last().open();
    await expect(socket.opened).resolves.toBeUndefined();
    last().receive('{"type":"hello"}');
    last().receive('{"type":"ping"}');
    expect(onMessage.mock.calls.map(([message]) => message.data)).toEqual([
      { type: 'hello' },
      { type: 'ping' },
    ]);
    expect(last().sent).toEqual(['{"type":"pong"}']);
    expect(socket.status).toBe('open');
    expect(statuses).toEqual(['connecting', 'open']);
    socket.close();
  });

  it('reconnects with backoff after an unclean drop and reports the recovery', () => {
    const onReconnecting = jest.fn();
    const onReconnected = jest.fn();
    const socket = createWebSocket('wss://x/ws', {
      jitter: 0,
      waitForOnline: false,
      onReconnecting,
      onReconnected,
    });
    last().open();
    last().drop();
    expect(onReconnecting).toHaveBeenCalledWith(1, 10);
    expect(FakeSocket.instances).toHaveLength(1);
    jest.advanceTimersByTime(1000);
    expect(FakeSocket.instances).toHaveLength(2);
    last().open();
    expect(onReconnected).toHaveBeenCalledTimes(1);
    socket.close();
  });

  it('stops for good on a rejection code and rejects `opened`', async () => {
    const onLost = jest.fn();
    const socket = createWebSocket('wss://x/ws', { onLost, waitForOnline: false });
    last().drop(4401, true);
    expect(onLost).toHaveBeenCalledWith('rejected');
    await expect(socket.opened).rejects.toThrow('websocket_rejected');
    jest.advanceTimersByTime(60_000);
    expect(FakeSocket.instances).toHaveLength(1);
    expect(socket.status).toBe('error');
  });

  it('rejects `opened` with a typed WebSocketOpenError', async () => {
    const closedEarly = createWebSocket('wss://x/ws', { waitForOnline: false });
    closedEarly.close();
    const closedError = await closedEarly.opened.catch((error: unknown) => error);
    expect(closedError).toBeInstanceOf(WebSocketOpenError);
    expect(closedError).toBeInstanceOf(Error);
    expect(closedError).toMatchObject({ name: 'WebSocketOpenError', code: 'websocket_closed', message: 'websocket_closed' });

    const rejected = createWebSocket('wss://x/ws', { waitForOnline: false });
    last().drop(4401, true);
    const rejectedError = await rejected.opened.catch((error: unknown) => error);
    expect(rejectedError).toBeInstanceOf(WebSocketOpenError);
    expect(rejectedError).toMatchObject({ code: 'websocket_rejected', message: 'websocket_rejected' });
  });

  it('reports exhaustion once the retry budget is spent', () => {
    const onLost = jest.fn();
    createWebSocket('wss://x/ws', { maxRetries: 1, jitter: 0, onLost, waitForOnline: false });
    last().drop();
    jest.advanceTimersByTime(1000);
    last().drop();
    expect(onLost).toHaveBeenCalledWith('exhausted');
  });

  it('abandons a handshake that hangs and tries again', () => {
    const socket = createWebSocket('wss://x/ws', {
      handshakeTimeout: 500,
      jitter: 0,
      waitForOnline: false,
    });
    jest.advanceTimersByTime(500);
    expect(FakeSocket.instances[0].closedWith).not.toBeNull();
    jest.advanceTimersByTime(1000);
    expect(FakeSocket.instances).toHaveLength(2);
    socket.close();
  });

  it('treats a silent open socket as dead', () => {
    const socket = createWebSocket('wss://x/ws', {
      silenceTimeout: 1000,
      jitter: 0,
      waitForOnline: false,
    });
    last().open();
    jest.advanceTimersByTime(900);
    last().receive('{}');
    jest.advanceTimersByTime(900);
    expect(FakeSocket.instances).toHaveLength(1);
    jest.advanceTimersByTime(100);
    expect(socket.status).toBe('closed');
    jest.advanceTimersByTime(1000);
    expect(FakeSocket.instances).toHaveLength(2);
    socket.close();
  });

  it('queues while closed and drops payloads of another principal', () => {
    let principal = 'ana';
    const socket = createWebSocket('wss://x/ws', {
      queueWhileClosed: true,
      getPrincipal: () => principal,
      waitForOnline: false,
    });
    expect(socket.send('a1')).toBe(true);
    principal = 'bia';
    expect(socket.send('b1')).toBe(true);
    last().open();
    expect(last().sent).toEqual(['b1']);
    socket.close();
    expect(socket.send('late')).toBe(false);
  });

  it('drops frames the schema refuses and reports why', () => {
    const onMessage = jest.fn();
    const onValidationError = jest.fn();
    const schema = {
      safeParse: (value: unknown) =>
        typeof (value as { id?: unknown }).id === 'number'
          ? { success: true as const, data: value as { id: number } }
          : { success: false as const, error: { issues: [{ message: 'id', path: ['id'] }] } },
    };
    const socket = createWebSocket('wss://x/ws', { schema, onMessage, onValidationError });
    last().open();
    last().receive('{"id":"x"}');
    last().receive('{"id":2}');
    expect(onValidationError).toHaveBeenCalledWith([{ path: 'id', message: 'id' }], '{"id":"x"}');
    expect(onMessage).toHaveBeenCalledTimes(1);
    expect(onMessage.mock.calls[0][0].data).toEqual({ id: 2 });
    socket.close();
  });

  it('drops a non-JSON frame when onParseError is set', () => {
    const onMessage = jest.fn();
    const onParseError = jest.fn();
    const socket = createWebSocket('wss://x/ws', { onMessage, onParseError });
    last().open();
    last().receive('not json');
    expect(onParseError).toHaveBeenCalledWith(expect.any(Error), 'not json');
    expect(onMessage).not.toHaveBeenCalled();
    socket.close();
  });

  it('waits for the network while offline instead of burning retries', async () => {
    let listener: ((state: { isConnected: boolean }) => void) | undefined;
    (Network.addNetworkStateListener as jest.Mock).mockImplementation((fn) => {
      listener = fn;
      return { remove: jest.fn() };
    });
    (Network.getNetworkStateAsync as jest.Mock).mockResolvedValue({ isConnected: false });
    const socket = createWebSocket('wss://x/ws', { jitter: 0 });
    await Promise.resolve();
    last().drop();
    jest.advanceTimersByTime(60_000);
    expect(FakeSocket.instances).toHaveLength(1);
    listener?.({ isConnected: true });
    expect(FakeSocket.instances).toHaveLength(2);
    socket.close();
  });

  it('reconnect() reopens a closed controller', () => {
    const socket = createWebSocket('wss://x/ws', { waitForOnline: false });
    socket.close();
    expect(socket.status).toBe('closed');
    socket.reconnect();
    expect(FakeSocket.instances).toHaveLength(2);
    expect(socket.status).toBe('connecting');
    socket.close();
  });
});
