type RuntimeModule = typeof import('../runtime');

function freshRuntime(factory: () => unknown): RuntimeModule {
  jest.resetModules();
  jest.doMock('react-native-executorch', factory, { virtual: true });
  return require('../runtime') as RuntimeModule;
}

afterEach(() => {
  jest.dontMock('react-native-executorch');
});

describe('executorch runtime loader (experimental spike)', () => {
  it('turns a missing package into ExecuTorchRuntimeUnavailableError naming install steps', async () => {
    const runtime = freshRuntime(() => {
      throw new Error("Cannot find module 'react-native-executorch'");
    });

    expect(runtime.EXECUTORCH_PACKAGE).toBe('react-native-executorch');
    expect(runtime.EXECUTORCH_BLOB_UTIL_PACKAGE).toBe('react-native-blob-util');
    expect(runtime.isExecuTorchRuntimeAvailable()).toBe(false);
    expect(() => runtime.execuTorchRuntime()).toThrow(runtime.ExecuTorchRuntimeUnavailableError);
    await expect(runtime.loadExecuTorchRuntime()).rejects.toThrow(
      /npx expo install react-native-executorch react-native-blob-util/,
    );

    try {
      runtime.execuTorchRuntime();
    } catch (error) {
      expect((error as Error).name).toBe('ExecuTorchRuntimeUnavailableError');
      expect((error as Error).message).toMatch(/Expo Go is not supported/);
      expect(((error as Error).cause as Error).message).toMatch(/Cannot find module/);
    }
  });

  it('rejects a module without ExecutorchModule or CV exports', () => {
    const runtime = freshRuntime(() => ({ version: '1.0.0' }));
    expect(() => runtime.execuTorchRuntime()).toThrow(
      /does not expose ExecutorchModule or CV modules/,
    );
  });

  it('loads and caches a compatible module', async () => {
    const fake = { ClassificationModule: { fromModelName: jest.fn() } };
    const factory = jest.fn(() => fake);
    const runtime = freshRuntime(factory);

    expect(runtime.isExecuTorchRuntimeAvailable()).toBe(true);
    expect(runtime.execuTorchRuntime()).toBe(fake);
    await expect(runtime.loadExecuTorchRuntime()).resolves.toBe(fake);
    expect(factory).toHaveBeenCalledTimes(1);
  });

  it('does not cache a failed load', () => {
    let installed = false;
    const fake = { ExecutorchModule: class {} };
    const runtime = freshRuntime(() => {
      if (!installed) throw new Error('missing');
      return fake;
    });

    expect(runtime.isExecuTorchRuntimeAvailable()).toBe(false);
    installed = true;
    expect(runtime.isExecuTorchRuntimeAvailable()).toBe(true);
  });

  it('matches wrapped errors through the cause chain', () => {
    const runtime = freshRuntime(() => {
      throw new Error('missing');
    });
    const inner = new runtime.ExecuTorchRuntimeUnavailableError('missing runtime');
    const wrapped = new Error('load failed', { cause: inner });

    expect(wrapped instanceof runtime.ExecuTorchRuntimeUnavailableError).toBe(true);
    expect(new Error('unrelated') instanceof runtime.ExecuTorchRuntimeUnavailableError).toBe(
      false,
    );
  });
});
