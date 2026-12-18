import type * as RealOrt from 'onnxruntime-react-native';

import type { OrtRuntime } from '../types';

type RuntimeModule = typeof import('../runtime');

type RealSatisfiesStructural = typeof RealOrt extends OrtRuntime ? true : false;
const realSatisfiesStructural: RealSatisfiesStructural = true;

function freshRuntime(factory: () => unknown): RuntimeModule {
  jest.resetModules();
  jest.doMock('onnxruntime-react-native', factory);
  return require('../runtime') as RuntimeModule;
}

afterEach(() => {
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
});
