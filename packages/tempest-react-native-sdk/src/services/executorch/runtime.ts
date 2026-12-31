/**
 * Lazy access to `react-native-executorch`, an experimental optional peer for
 * on-device `.pte` inference (spike for #125).
 *
 * Mirrors `services/onnx/runtime.ts`: the `require` sits directly inside a
 * `try` block so Metro (`transformer.allowOptionalDependencies`) treats the
 * package as optional and bundles apps that only use ONNX or pure helpers.
 *
 * Native binding detection under Metro is intentionally deferred until the
 * spike is exercised against a real `react-native-executorch@1.0.0`
 * development build, so we do not guess an undocumented `NativeModules` key.
 */

import type { ExecuTorchRuntime } from './types';

/** npm name of the ExecuTorch runtime package. */
export const EXECUTORCH_PACKAGE = 'react-native-executorch';

/** Extra peer dependency required by `react-native-executorch@1.0.0`. */
export const EXECUTORCH_BLOB_UTIL_PACKAGE = 'react-native-blob-util';

/** How deep {@link ExecuTorchRuntimeUnavailableError}'s `instanceof` follows `cause`. */
const MAX_CAUSE_DEPTH = 8;

/**
 * Thrown when `react-native-executorch` cannot be loaded in the current build.
 *
 * Either the package (or its peer `react-native-blob-util`) is not installed,
 * or the app is running without the native module (such as in Expo Go).
 */
export class ExecuTorchRuntimeUnavailableError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ExecuTorchRuntimeUnavailableError';
  }

  /**
   * Match a real instance, or an error whose `cause` chain holds one.
   *
   * @param value The left operand of `instanceof`.
   * @returns Whether `value` reports a missing ExecuTorch runtime.
   */
  static [Symbol.hasInstance](value: unknown): boolean {
    const isOwn = (candidate: unknown): boolean =>
      Function.prototype[Symbol.hasInstance].call(this, candidate);
    if (this !== ExecuTorchRuntimeUnavailableError) return isOwn(value);
    let current: unknown = value;
    for (let depth = 0; depth <= MAX_CAUSE_DEPTH; depth += 1) {
      if (isOwn(current)) return true;
      if (typeof current !== 'object' || current === null || !('cause' in current)) return false;
      current = (current as { cause?: unknown }).cause;
    }
    return false;
  }
}

let runtime: ExecuTorchRuntime | undefined;

/**
 * Build the standard unavailable error with installation steps and cause.
 *
 * @param cause Underlying error that stopped loading.
 * @returns An {@link ExecuTorchRuntimeUnavailableError}.
 */
function unavailableError(cause: unknown): ExecuTorchRuntimeUnavailableError {
  return new ExecuTorchRuntimeUnavailableError(
    `Experimental ExecuTorch inference needs ${EXECUTORCH_PACKAGE} and ` +
      `${EXECUTORCH_BLOB_UTIL_PACKAGE} (New Architecture + development build; ` +
      'Expo Go is not supported). Install them with ' +
      `\`npx expo install ${EXECUTORCH_PACKAGE} ${EXECUTORCH_BLOB_UTIL_PACKAGE}\` ` +
      'and run `npx expo run:android|ios` or `eas build --profile development`. ' +
      `Original error: ${cause instanceof Error ? cause.message : String(cause)}`,
    { cause },
  );
}

/**
 * Check that a loaded module exposes at least one ExecuTorch vision entry.
 *
 * @param mod Module namespace returned by `require`.
 * @returns Validated runtime namespace.
 * @throws {ExecuTorchRuntimeUnavailableError} When the module lacks expected symbols.
 */
function assertRuntime(mod: ExecuTorchRuntime | null | undefined): ExecuTorchRuntime {
  if (
    mod === null ||
    mod === undefined ||
    (mod.ExecutorchModule === undefined &&
      mod.ClassificationModule === undefined &&
      mod.ObjectDetectionModule === undefined &&
      mod.SemanticSegmentationModule === undefined)
  ) {
    throw new ExecuTorchRuntimeUnavailableError(
      `${EXECUTORCH_PACKAGE} loaded but does not expose ExecutorchModule or CV modules; ` +
        'check that the installed version matches the spike target (>=1.0.0).',
    );
  }
  return mod;
}

/**
 * Require `react-native-executorch` directly inside `try` without caching errors.
 *
 * @returns Loaded runtime namespace.
 * @throws {ExecuTorchRuntimeUnavailableError} When unavailable or incompatible.
 */
function requireRuntime(): ExecuTorchRuntime {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-executorch') as ExecuTorchRuntime | null | undefined;
    return assertRuntime(mod);
  } catch (error) {
    if (error instanceof ExecuTorchRuntimeUnavailableError) throw error;
    throw unavailableError(error);
  }
}

/**
 * Return the cached ExecuTorch runtime namespace, loading it on first call.
 *
 * Failed loads are not cached so reloading after installing the native build
 * recovers cleanly.
 *
 * @returns The `react-native-executorch` namespace.
 * @throws {ExecuTorchRuntimeUnavailableError} When missing or incompatible.
 */
export function execuTorchRuntime(): ExecuTorchRuntime {
  runtime ??= requireRuntime();
  return runtime;
}

/**
 * Load `react-native-executorch` once and resolve its namespace.
 *
 * @returns The runtime namespace.
 * @throws {ExecuTorchRuntimeUnavailableError} When missing or incompatible.
 */
export async function loadExecuTorchRuntime(): Promise<ExecuTorchRuntime> {
  return execuTorchRuntime();
}

/**
 * Whether `react-native-executorch` can be loaded in the current binary.
 *
 * @returns `true` when {@link execuTorchRuntime} succeeds.
 */
export function isExecuTorchRuntimeAvailable(): boolean {
  try {
    execuTorchRuntime();
    return true;
  } catch {
    return false;
  }
}
