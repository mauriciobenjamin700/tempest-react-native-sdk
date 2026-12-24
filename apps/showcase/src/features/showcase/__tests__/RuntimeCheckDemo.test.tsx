import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { TempestProvider, createMemoryStorage } from 'tempest-react-native-sdk';
import * as vision from 'tempest-react-native-sdk/vision';

import { DemoRenderer } from '../components/DemoRenderer';
import {
  checkRealLoad,
  detectEngine,
  runInstanceofChecks,
} from '../components/demos/RuntimeCheckDemo/runtimeChecks';

type RuntimeChecksModule = typeof import('../components/demos/RuntimeCheckDemo/runtimeChecks');

const mockOrtLoad = jest.fn();

const defaultOrtMock = () => {
  mockOrtLoad();
  throw new Error("Cannot find module 'onnxruntime-react-native'");
};

jest.mock('onnxruntime-react-native', () => defaultOrtMock());

jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (fn: (...args: unknown[]) => void, ...args: unknown[]) => fn(...args),
}));

jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const { View } = require('react-native');

  return {
    __esModule: true,
    default: { View },
    Easing: { bezier: () => (value: number) => value },
    ReduceMotion: { System: 'system' },
    interpolate: (value: number) => value,
    useReducedMotion: () => false,
    useSharedValue: (initial: number) => {
      const ref = React.useRef(null);
      if (ref.current === null) {
        let current = initial;
        ref.current = {
          get: () => current,
          set: (next: number) => {
            current = next;
          },
        };
      }
      return ref.current;
    },
    useAnimatedStyle: (updater: () => Record<string, unknown>) => updater(),
    withTiming: (
      toValue: number,
      _config?: unknown,
      callback?: (finished?: boolean) => void
    ) => {
      callback?.(true);
      return toValue;
    },
    withSpring: (
      toValue: number,
      _config?: unknown,
      callback?: (finished?: boolean) => void
    ) => {
      callback?.(true);
      return toValue;
    },
  };
});

jest.mock('react-native-gesture-handler', () => {
  const { View } = require('react-native');
  const createPan = () => {
    const pan = {
      onUpdate: () => pan,
      onEnd: () => pan,
    };
    return pan;
  };

  return {
    Gesture: { Pan: createPan },
    GestureDetector: ({ children }: { children: unknown }) => children,
    GestureHandlerRootView: View,
    usePanGesture: (config: unknown) => config,
    useTapGesture: (config: unknown) => config,
    useExclusiveGestures: (...gestures: unknown[]) => gestures,
  };
});

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaProvider: ({ children }: { children: ReactNode }) => children,
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 16, left: 0 }),
  };
});

function renderWithProviders(ui: ReactNode) {
  const storage = createMemoryStorage();
  return render(
    <TempestProvider storage={storage} initialThemePreference="light">
      {ui}
    </TempestProvider>
  );
}

/**
 * Run a `checkRealLoad()` call against a fresh module registry with a custom
 * `onnxruntime-react-native` mock.
 *
 * @param factory Mock module factory for `onnxruntime-react-native`.
 * @returns The check result returned by `checkRealLoad()`.
 */
async function runRealLoadWithMock(factory: () => unknown) {
  try {
    let result!: Awaited<ReturnType<typeof checkRealLoad>>;
    await jest.isolateModulesAsync(async () => {
      jest.doMock('onnxruntime-react-native', factory);
      const mod =
        require('../components/demos/RuntimeCheckDemo/runtimeChecks') as RuntimeChecksModule;
      result = await mod.checkRealLoad();
    });
    return result;
  } finally {
    jest.doMock('onnxruntime-react-native', () => defaultOrtMock());
  }
}

describe('runtimeChecks', () => {
  const originalHermesDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'HermesInternal');

  afterEach(() => {
    mockOrtLoad.mockClear();
    jest.restoreAllMocks();
    if (originalHermesDescriptor) {
      Object.defineProperty(globalThis, 'HermesInternal', originalHermesDescriptor);
    } else {
      Reflect.deleteProperty(globalThis, 'HermesInternal');
    }
  });

  test('runInstanceofChecks returns the 5 expected ids in order, all passed', () => {
    const results = runInstanceofChecks();

    expect(results.map((item) => item.id)).toEqual([
      'direct',
      'vision',
      'tabular',
      'cause',
      'other',
    ]);
    expect(results.every((item) => item.passed)).toBe(true);
    expect(mockOrtLoad).not.toHaveBeenCalled();
  });

  test('detectEngine returns Hermes when globalThis.HermesInternal is present', () => {
    Object.defineProperty(globalThis, 'HermesInternal', {
      value: {},
      configurable: true,
    });

    expect(detectEngine()).toBe('Hermes');
  });

  test('detectEngine returns outro when globalThis.HermesInternal is absent', () => {
    Reflect.deleteProperty(globalThis, 'HermesInternal');

    expect(detectEngine()).toBe('outro');
  });

  test('checkRealLoad passes when onnxruntime-react-native throws on require', async () => {
    const result = await runRealLoadWithMock(() => {
      throw new Error("Cannot find module 'onnxruntime-react-native'");
    });

    expect(result).toEqual({
      id: 'real-load',
      label: expect.any(String),
      passed: true,
      detail: 'ONNX ausente, erro reconhecido',
    });
  });

  test('checkRealLoad passes when runtime is present and rejects invalid model bytes', async () => {
    const result = await runRealLoadWithMock(() => ({
      InferenceSession: {
        create: jest.fn().mockRejectedValue(new Error('invalid protobuf')),
      },
      Tensor: function MockTensor() {},
    }));

    expect(result).toEqual({
      id: 'real-load',
      label: expect.any(String),
      passed: true,
      detail: 'ONNX presente, modelo inválido recusado',
    });
  });

  test('checkRealLoad fails when runtime resolves unexpectedly', async () => {
    const result = await runRealLoadWithMock(() => ({
      InferenceSession: {
        create: jest.fn().mockResolvedValue({
          inputNames: [],
          outputNames: [],
          run: jest.fn(),
        }),
      },
      Tensor: function MockTensor() {},
    }));

    expect(result.id).toBe('real-load');
    expect(result.passed).toBe(false);
    expect(result.detail.length).toBeGreaterThan(0);
  });

  test('checkRealLoad fails with name and message on unexpected non-ModelLoadError', async () => {
    jest.spyOn(vision.OrtSession, 'create').mockRejectedValue(new TypeError('boom'));

    const result = await checkRealLoad();

    expect(result.id).toBe('real-load');
    expect(result.passed).toBe(false);
    expect(result.detail).toContain('TypeError: boom');
  });
});

describe('RuntimeCheckDemo UI', () => {
  const originalHermesDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'HermesInternal');

  afterEach(() => {
    mockOrtLoad.mockClear();
    jest.restoreAllMocks();
    if (originalHermesDescriptor) {
      Object.defineProperty(globalThis, 'HermesInternal', originalHermesDescriptor);
    } else {
      Reflect.deleteProperty(globalThis, 'HermesInternal');
    }
  });

  test('does not load ONNX on mount or when running pure checks, and renders 5 de 5 passaram', async () => {
    Object.defineProperty(globalThis, 'HermesInternal', {
      value: {},
      configurable: true,
    });

    const { getByRole, getByTestId, getByText } = await renderWithProviders(
      <DemoRenderer slug="runtime-check" />
    );

    expect(getByTestId('playground-runtime-check')).toBeTruthy();
    expect(getByText('Motor: Hermes')).toBeTruthy();
    expect(
      getByText('No Expo Go, o ONNX não existe: o esperado é "ONNX ausente, erro reconhecido".')
    ).toBeTruthy();
    expect(mockOrtLoad).not.toHaveBeenCalled();

    await fireEvent.press(getByRole('button', { name: 'Rodar checagens' }));

    expect(getByText('5 de 5 passaram')).toBeTruthy();
    expect(mockOrtLoad).not.toHaveBeenCalled();
  });

  test('shows Motor: outro when HermesInternal is absent', async () => {
    Reflect.deleteProperty(globalThis, 'HermesInternal');

    const { getByText } = await renderWithProviders(<DemoRenderer slug="runtime-check" />);

    expect(getByText('Motor: outro')).toBeTruthy();
  });

  test('keeps previous results and disables the real-load button while loading', async () => {
    let rejectCreate!: (reason?: unknown) => void;
    const pendingCreate = new Promise<never>((_resolve, reject) => {
      rejectCreate = reject;
    });
    jest.spyOn(vision.OrtSession, 'create').mockReturnValue(pendingCreate);

    const { getByRole, getByText } = await renderWithProviders(
      <DemoRenderer slug="runtime-check" />
    );

    await fireEvent.press(getByRole('button', { name: 'Rodar checagens' }));
    expect(getByText('5 de 5 passaram')).toBeTruthy();

    const realLoadButton = getByRole('button', { name: 'Carregar modelo de teste' });
    await fireEvent.press(realLoadButton);

    await waitFor(() => {
      expect(getByRole('button', { name: 'Carregar modelo de teste' }).props.accessibilityState.disabled).toBe(
        true
      );
    });
    expect(getByText('5 de 5 passaram')).toBeTruthy();

    const unavailable = new vision.OrtRuntimeUnavailableError('missing');
    await act(async () => {
      rejectCreate(new vision.ModelLoadError('missing runtime', { cause: unavailable }));
    });

    await waitFor(() => {
      expect(getByText('ONNX ausente, erro reconhecido')).toBeTruthy();
    });
    expect(getByText('6 de 6 passaram')).toBeTruthy();
    expect(getByText('Erro direto é reconhecido')).toBeTruthy();
    expect(getByText('Outro erro não é confundido')).toBeTruthy();
    expect(getByRole('button', { name: 'Carregar modelo de teste' }).props.accessibilityState.disabled).toBe(
      false
    );
  });
});
