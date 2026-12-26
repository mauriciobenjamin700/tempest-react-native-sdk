import { createHttpLogSink, createWebSocketLogSink, type WebSocketLike } from '../remoteSink';

function createMockSocket(): WebSocketLike & {
  sent: string[];
  emitOpen: () => void;
  emitClose: () => void;
  emitError: (error: unknown) => void;
} {
  let state = 0;
  const sent: string[] = [];
  const socket: WebSocketLike & {
    sent: string[];
    emitOpen: () => void;
    emitClose: () => void;
    emitError: (error: unknown) => void;
  } = {
    get readyState() {
      return state;
    },
    onopen: null,
    onclose: null,
    onerror: null,
    sent,
    send(data: string) {
      sent.push(data);
    },
    close() {
      state = 3;
      this.onclose?.(undefined);
    },
    emitOpen() {
      state = 1;
      this.onopen?.(undefined);
    },
    emitClose() {
      state = 3;
      this.onclose?.(undefined);
    },
    emitError(error: unknown) {
      this.onerror?.(error);
    },
  };
  return socket;
}

describe('createWebSocketLogSink', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('queues entries while disconnected and flushes them when open', () => {
    const socket = createMockSocket();
    const ws = createWebSocketLogSink({
      url: 'ws://localhost:9090/logs',
      socketFactory: () => socket,
    });

    ws.sink({ level: 'info', message: 'first', timestamp: 1 });
    ws.sink({ level: 'warn', message: 'second', timestamp: 2 });
    expect(ws.isConnected()).toBe(false);
    expect(ws.queuedCount()).toBe(2);

    socket.emitOpen();
    expect(ws.isConnected()).toBe(true);
    expect(ws.queuedCount()).toBe(0);
    expect(socket.sent).toHaveLength(2);
    expect(JSON.parse(socket.sent[0])).toEqual({ level: 'info', message: 'first', timestamp: 1 });

    ws.sink({ level: 'error', message: 'third', timestamp: 3 });
    expect(socket.sent).toHaveLength(3);
  });

  it('drops the oldest queued entry when maxQueue is exceeded', () => {
    const socket = createMockSocket();
    const ws = createWebSocketLogSink({
      url: 'ws://localhost:9090/logs',
      socketFactory: () => socket,
      maxQueue: 2,
    });

    ws.sink({ level: 'info', message: '1', timestamp: 1 });
    ws.sink({ level: 'info', message: '2', timestamp: 2 });
    ws.sink({ level: 'info', message: '3', timestamp: 3 });
    socket.emitOpen();

    expect(socket.sent.map((frame) => JSON.parse(frame).message)).toEqual(['2', '3']);
  });

  it('reconnects after unexpected close and stops after close()', () => {
    const sockets: ReturnType<typeof createMockSocket>[] = [];
    const ws = createWebSocketLogSink({
      url: 'ws://localhost:9090/logs',
      reconnectDelayMs: 500,
      socketFactory: () => {
        const next = createMockSocket();
        sockets.push(next);
        return next;
      },
    });

    ws.connect();
    expect(sockets).toHaveLength(1);

    sockets[0].emitClose();
    jest.advanceTimersByTime(500);
    expect(sockets).toHaveLength(2);

    ws.close();
    jest.advanceTimersByTime(5000);
    expect(sockets).toHaveLength(2);
  });

  it('is a no-op when disabled', () => {
    const factory = jest.fn();
    const ws = createWebSocketLogSink({
      url: 'ws://localhost:9090/logs',
      enabled: false,
      socketFactory: factory,
    });

    ws.connect();
    ws.sink({ level: 'info', message: 'ignored', timestamp: 1 });
    expect(factory).not.toHaveBeenCalled();
    expect(ws.isConnected()).toBe(false);
    expect(ws.queuedCount()).toBe(0);
  });
});

describe('createHttpLogSink', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('flushes immediately when batchSize is reached', async () => {
    const fetchFn = jest.fn().mockResolvedValue({ ok: true, status: 200 });
    const http = createHttpLogSink({
      url: 'http://localhost:8000/logs',
      batchSize: 2,
      flushIntervalMs: 0,
      fetchFn,
    });

    http.sink({ level: 'info', message: 'a', timestamp: 1 });
    expect(fetchFn).not.toHaveBeenCalled();

    http.sink({ level: 'error', message: 'b', timestamp: 2 });
    await Promise.resolve();

    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('http://localhost:8000/logs');
    expect(JSON.parse(init.body)).toEqual({
      entries: [
        { level: 'info', message: 'a', timestamp: 1 },
        { level: 'error', message: 'b', timestamp: 2 },
      ],
    });
    expect(http.pendingCount()).toBe(0);
  });

  it('flushes on the interval and reports errors without throwing', async () => {
    const onError = jest.fn();
    const fetchFn = jest.fn().mockRejectedValue(new Error('offline'));
    const http = createHttpLogSink({
      url: 'http://localhost:8000/logs',
      batchSize: 10,
      flushIntervalMs: 1000,
      fetchFn,
      onError,
    });

    http.sink({ level: 'warn', message: 'slow', timestamp: 1 });
    jest.advanceTimersByTime(1000);
    await Promise.resolve();
    await Promise.resolve();

    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(expect.any(Error));
    http.dispose();
  });

  it('is a no-op when disabled', async () => {
    const fetchFn = jest.fn();
    const http = createHttpLogSink({
      url: 'http://localhost:8000/logs',
      enabled: false,
      fetchFn,
    });

    http.sink({ level: 'info', message: 'ignored', timestamp: 1 });
    await http.flush();
    http.dispose();
    expect(fetchFn).not.toHaveBeenCalled();
    expect(http.pendingCount()).toBe(0);
  });
});
