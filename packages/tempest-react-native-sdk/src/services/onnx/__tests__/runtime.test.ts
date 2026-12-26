import type * as RealOrt from 'onnxruntime-react-native';

import type { OrtRuntime } from '../types';

type RuntimeModule = typeof import('../runtime');
type VisionEntry = typeof import('../../../sdk/vision');
type TabularEntry = typeof import('../../../sdk/tabular');

type RealSatisfiesStructural = typeof RealOrt extends OrtRuntime ? true : false;
const realSatisfiesStructural: RealSatisfiesStructural = true;

const restorers: (() => void)[] = [];

function saveProperty(target: object, key: string): void {
  const descriptor = Object.getOwnPropertyDescriptor(target, key);
  restorers.push(() => {
    if (descriptor) {
      Object.defineProperty(target, key, descriptor);
    } else {
      Reflect.deleteProperty(target, key);
    }
  });
}

function configureEnvironment(options: {
  metro?: boolean;
  ortApi?: unknown;
  nativeModule?: unknown;
}): void {
  saveProperty(globalThis, '__r');
  if (options.metro) {
    Object.defineProperty(globalThis, '__r', {
      value: jest.fn(),
      configurable: true,
      writable: true,
    });
  } else {
    Reflect.deleteProperty(globalThis, '__r');
  }

  saveProperty(globalThis, 'OrtApi');
  if (options.ortApi !== undefined) {
    Object.defineProperty(globalThis, 'OrtApi', {
      value: options.ortApi,
      configurable: true,
      writable: true,
    });
  } else {
    Reflect.deleteProperty(globalThis, 'OrtApi');
  }

  const { NativeModules } = require('react-native') as {
    NativeModules: Record<string, unknown>;
  };
  saveProperty(NativeModules, 'Onnxruntime');
  if (options.nativeModule !== undefined) {
    Object.defineProperty(NativeModules, 'Onnxruntime', {
      value: options.nativeModule,
      configurable: true,
      writable: true,
    });
  } else {
    Reflect.deleteProperty(NativeModules, 'Onnxruntime');
  }
}

function freshRuntime(factory: () => unknown): RuntimeModule {
  jest.resetModules();
  jest.doMock('onnxruntime-react-native', factory);
  return require('../runtime') as RuntimeModule;
}

afterEach(() => {
  while (restorers.length > 0) {
    restorers.pop()!();
  }
  jest.dontMock('onnxruntime-react-native');
});

describe('onnx runtime loader', () => {
  it('declares types the real package satisfies', () => {
    expect(realSatisfiesStructural).toBe(true);
  });

  it('turns a missing package into OrtRuntimeUnavailableError naming the fix', async () => {
    const runtime = freshRuntime(() => {
      throw new Error("Cannot find module 'onnxruntime-react-native'");
    });
    expect(runtime.isOrtRuntimeAvailable()).toBe(false);
    expect(() => runtime.ortRuntime()).toThrow(runtime.OrtRuntimeUnavailableError);
    await expect(runtime.loadOrtRuntime()).rejects.toThrow(/npx expo install onnxruntime-react-native/);
    try {
      runtime.ortRuntime();
    } catch (error) {
      expect((error as Error).name).toBe('OrtRuntimeUnavailableError');
      expect((error as Error).message).toMatch(/development build/);
      expect(((error as Error).cause as Error).message).toMatch(/Cannot find module/);
    }
  });

  it('reports a package without the native binding (Expo Go) the same way', () => {
    const runtime = freshRuntime(() => {
      throw new TypeError("Cannot read property 'install' of undefined");
    });
    expect(() => runtime.ortRuntime()).toThrow(/Expo Go does not include its native module/);
  });

  it('rejects a module that does not look like the runtime', () => {
    const runtime = freshRuntime(() => ({ version: '1.0.0' }));
    expect(() => runtime.ortRuntime()).toThrow(/does not expose InferenceSession and Tensor/);
  });

  it('loads and caches the runtime when present', async () => {
    const fake = { InferenceSession: { create: jest.fn() }, Tensor: class {} };
    const factory = jest.fn(() => fake);
    const runtime = freshRuntime(factory);
    expect(runtime.isOrtRuntimeAvailable()).toBe(true);
    expect(runtime.ortRuntime()).toBe(fake);
    await expect(runtime.loadOrtRuntime()).resolves.toBe(fake);
    expect(factory).toHaveBeenCalledTimes(1);
  });

  it('does not cache a failure', () => {
    let installed = false;
    const fake = { InferenceSession: { create: jest.fn() }, Tensor: class {} };
    const runtime = freshRuntime(() => {
      if (!installed) throw new Error('missing');
      return fake;
    });
    expect(runtime.isOrtRuntimeAvailable()).toBe(false);
    installed = true;
    expect(runtime.isOrtRuntimeAvailable()).toBe(true);
  });

  it('refuses to evaluate the package under Metro when neither OrtApi nor NativeModules.Onnxruntime exists', () => {
    const factory = jest.fn(() => {
      throw new TypeError("Cannot read property 'install' of undefined");
    });
    const runtime = freshRuntime(factory);
    configureEnvironment({ metro: true });

    expect(runtime.isOrtRuntimeAvailable()).toBe(false);
    expect(() => runtime.ortRuntime()).toThrow(runtime.OrtRuntimeUnavailableError);
    expect(() => runtime.ortRuntime()).toThrow(/Expo Go/);
    expect(factory).not.toHaveBeenCalled();
  });

  it('loads the package under Metro when NativeModules.Onnxruntime is present', () => {
    const fake = { InferenceSession: { create: jest.fn() }, Tensor: class {} };
    const factory = jest.fn(() => fake);
    const runtime = freshRuntime(factory);
    configureEnvironment({ metro: true, nativeModule: { install: jest.fn() } });

    expect(runtime.isOrtRuntimeAvailable()).toBe(true);
    expect(runtime.ortRuntime()).toBe(fake);
    expect(factory).toHaveBeenCalledTimes(1);
  });

  it('loads the package under Metro when OrtApi is already installed even without NativeModules.Onnxruntime', () => {
    const fake = { InferenceSession: { create: jest.fn() }, Tensor: class {} };
    const factory = jest.fn(() => fake);
    const runtime = freshRuntime(factory);
    configureEnvironment({ metro: true, ortApi: {} });

    expect(runtime.isOrtRuntimeAvailable()).toBe(true);
    expect(runtime.ortRuntime()).toBe(fake);
    expect(factory).toHaveBeenCalledTimes(1);
  });

  it('loads the mocked package outside Metro even when the native binding is absent', () => {
    const fake = { InferenceSession: { create: jest.fn() }, Tensor: class {} };
    const factory = jest.fn(() => fake);
    const runtime = freshRuntime(factory);
    configureEnvironment({ metro: false });

    expect(runtime.isOrtRuntimeAvailable()).toBe(true);
    expect(runtime.ortRuntime()).toBe(fake);
    expect(factory).toHaveBeenCalledTimes(1);
  });

  it('rejects OrtSession.create and TabularPredictor.create with module ModelLoadError under Metro without native binding', async () => {
    const factory = jest.fn(() => {
      throw new TypeError("Cannot read property 'install' of undefined");
    });
    jest.resetModules();
    jest.doMock('onnxruntime-react-native', factory);
    configureEnvironment({ metro: true });

    const vision = require('../../../sdk/vision') as VisionEntry;
    const tabular = require('../../../sdk/tabular') as TabularEntry;

    const visionError = await vision.OrtSession.create(new Uint8Array([0])).catch(
      (caught: unknown) => caught,
    );
    expect(visionError).toBeInstanceOf(vision.ModelLoadError);
    expect(visionError).toBeInstanceOf(vision.OrtRuntimeUnavailableError);
    expect((visionError as Error).message).toMatch(/Expo Go/);

    const tabularError = await tabular.TabularPredictor.create(new Uint8Array([0])).catch(
      (caught: unknown) => caught,
    );
    expect(tabularError).toBeInstanceOf(tabular.ModelLoadError);
    expect(tabularError).toBeInstanceOf(tabular.OrtRuntimeUnavailableError);
    expect((tabularError as Error).message).toMatch(/Expo Go/);

    expect(factory).not.toHaveBeenCalled();
  });
});
