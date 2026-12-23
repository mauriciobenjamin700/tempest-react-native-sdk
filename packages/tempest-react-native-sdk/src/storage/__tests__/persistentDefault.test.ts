type Backing = Map<string, string>;

function mockAsyncStorage(backing: Backing): void {
  jest.doMock('@react-native-async-storage/async-storage', () => ({
    __esModule: true,
    default: {
      getItem: jest.fn(async (key: string) => backing.get(key) ?? null),
      setItem: jest.fn(async (key: string, value: string) => {
        backing.set(key, value);
      }),
      removeItem: jest.fn(async (key: string) => {
        backing.delete(key);
      }),
      clear: jest.fn(async () => backing.clear()),
      getAllKeys: jest.fn(async () => [...backing.keys()]),
    },
  }));
}

function mockMissingAsyncStorage(): void {
  jest.doMock('@react-native-async-storage/async-storage', () => {
    throw new Error('[@RNC/AsyncStorage]: NativeModule: AsyncStorage is null.');
  });
}

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe('persistent defaults on native', () => {
  let warn: jest.SpyInstance;

  beforeEach(() => {
    jest.resetModules();
    warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.doMock('expo-crypto', () => ({ randomUUID: () => '3b241101-e2bb-4255-8caf-4136c566a962' }));
    jest.doMock('expo-network', () => ({ addNetworkStateListener: () => ({ remove: jest.fn() }) }));
  });

  afterEach(() => {
    warn.mockRestore();
    jest.dontMock('@react-native-async-storage/async-storage');
  });

  it('keeps the device_id in AsyncStorage when no storage is passed', async () => {
    const backing: Backing = new Map();
    mockAsyncStorage(backing);
    const { createDeviceFacts } = jest.requireActual('../../services/telemetry/deviceFacts');
    createDeviceFacts();
    await flush();
    expect(backing.get('tempest:device-id')).toBe('3b241101-e2bb-4255-8caf-4136c566a962');
    expect(warn).not.toHaveBeenCalled();
  });

  it('queues app errors in AsyncStorage when no storage is passed', async () => {
    const backing: Backing = new Map();
    mockAsyncStorage(backing);
    const { createAppErrorReporter } = jest.requireActual('../../services/telemetry/appErrorReporter');
    const reporter = createAppErrorReporter({ endpoint: 'https://x.test/api/app-errors', autoFlush: false });
    reporter.report(new Error('boom'));
    await flush();
    expect(backing.get('tempest:app-errors')).toContain('boom');
  });

  it('warns once per consumer when AsyncStorage is missing', async () => {
    mockMissingAsyncStorage();
    const { createDeviceFacts } = jest.requireActual('../../services/telemetry/deviceFacts');
    const { createAppErrorReporter } = jest.requireActual('../../services/telemetry/appErrorReporter');
    const { createLocalUploadStorage } = jest.requireActual('../../services/http/resumable/storage');
    createDeviceFacts();
    createDeviceFacts();
    createAppErrorReporter({ endpoint: 'https://x.test/api/app-errors', autoFlush: false });
    await createLocalUploadStorage().get('k');
    const messages = warn.mock.calls.map(([message]) => String(message));
    expect(messages.filter((message) => message.includes('createDeviceFacts'))).toHaveLength(1);
    expect(messages.filter((message) => message.includes('createAppErrorReporter'))).toHaveLength(1);
    expect(messages.filter((message) => message.includes('createLocalUploadStorage'))).toHaveLength(1);
  });

  it('stays in memory without warning when storage is null', () => {
    mockMissingAsyncStorage();
    const { createDeviceFacts } = jest.requireActual('../../services/telemetry/deviceFacts');
    const { createAppErrorReporter } = jest.requireActual('../../services/telemetry/appErrorReporter');
    createDeviceFacts({ storage: null });
    createAppErrorReporter({ endpoint: 'https://x.test/api/app-errors', storage: null, autoFlush: false });
    expect(warn).not.toHaveBeenCalled();
  });
});
