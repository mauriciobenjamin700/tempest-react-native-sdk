jest.mock('expo-network', () => {
  throw new Error("Cannot find module 'expo-network'");
});

type WsEntry = typeof import('../../../sdk/ws');

class FakeSocket {
  static instances: FakeSocket[] = [];
  readyState = 0;
  onopen: ((event: unknown) => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: ((event: unknown) => void) | null = null;
  onclose: ((event: { code: number; wasClean: boolean }) => void) | null = null;

  constructor(public url: string) {
    FakeSocket.instances.push(this);
  }

  send(): void {}

  close(): void {
    this.readyState = 3;
  }
}

beforeEach(() => {
  FakeSocket.instances = [];
  (globalThis as { WebSocket: unknown }).WebSocket = FakeSocket;
});

describe('/ws without expo-network', () => {
  const ws = require('../../../sdk/ws') as WsEntry;

  it('connects with waitForOnline: false', () => {
    const controller = ws.createWebSocket('wss://example.com/socket', { waitForOnline: false });
    expect(FakeSocket.instances).toHaveLength(1);
    controller.close();
  });

  it('connects with the default waitForOnline, treating the device as online', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const controller = ws.createWebSocket('wss://example.com/socket');
    expect(FakeSocket.instances).toHaveLength(1);
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/expo-network/));
    controller.close();
    warn.mockRestore();
  });
});
