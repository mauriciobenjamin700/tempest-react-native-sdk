describe('createExpoStorage', () => {
  afterEach(() => {
    jest.resetModules();
    jest.restoreAllMocks();
  });

  test('falls back to in-memory storage with a warning when the native module is missing', async () => {
    jest.doMock('@react-native-async-storage/async-storage', () => {
      throw new Error('[@RNC/AsyncStorage]: NativeModule: AsyncStorage is null.');
    });
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    let createExpoStorage!: typeof import('..').createExpoStorage;
    jest.isolateModules(() => {
      ({ createExpoStorage } = jest.requireActual<typeof import('..')>(
        '..'
      ));
    });

    const storage = createExpoStorage();
    expect(storage.persistent).toBe(false);

    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('in-memory storage'),
      expect.any(Error)
    );

    await storage.setItem('@test/key', 'value');
    expect(await storage.getItem('@test/key')).toBe('value');
    await storage.removeItem('@test/key');
    expect(await storage.getItem('@test/key')).toBeNull();
  });

  test('delegates to AsyncStorage when the native module is available', async () => {
    const backing = new Map<string, string>();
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
        clear: jest.fn(async () => {
          backing.clear();
        }),
      },
    }));
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    let createExpoStorage!: typeof import('..').createExpoStorage;
    jest.isolateModules(() => {
      ({ createExpoStorage } = jest.requireActual<typeof import('..')>(
        '..'
      ));
    });

    const storage = createExpoStorage();
    expect(storage.persistent).toBe(true);
    await storage.setItem('@test/key', 'native');

    expect(backing.get('@test/key')).toBe('native');
    expect(warnSpy).not.toHaveBeenCalled();
  });
});
