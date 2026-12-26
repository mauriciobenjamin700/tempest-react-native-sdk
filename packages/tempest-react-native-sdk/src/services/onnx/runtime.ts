/**
 * Lazy access to `onnxruntime-react-native`, an optional peer dependency.
 *
 * The module is never imported statically. A static import would make every
 * app that touches `tempest-react-native-sdk/vision` or `/tabular` install the
 * runtime, including apps that only use the pure-JS helpers (`softmax`, `nms`,
 * `CompactPredictor`), and would crash Expo Go at import time, because the
 * package installs its JSI binding as soon as it is evaluated.
 *
 * The `require` sits directly inside a `try` block on purpose: Metro (with
 * `transformer.allowOptionalDependencies`, `true` in both Metro's and Expo's
 * defaults) treats such a require as an optional dependency, so a project
 * without the package still bundles and the require throws only when it runs.
 * Keep it that way: nesting the require one block deeper (an `if` inside the
 * `try`) makes it a hard dependency again and breaks the bundle of every app
 * that did not install the runtime.
 */

import { NativeModules } from 'react-native';

import type { OrtRuntime } from './types';

/** npm name of the runtime this module loads. */
export const ORT_PACKAGE = 'onnxruntime-react-native';

/** How deep {@link OrtRuntimeUnavailableError}'s `instanceof` follows `cause`. */
const MAX_CAUSE_DEPTH = 8;

/**
 * The runtime could not be loaded.
 *
 * Either the package is not installed, or it is installed but its native
 * binding is not in the binary — the case in Expo Go, which only ships the
 * native modules bundled with it. The message names both fixes; the original
 * failure is kept as `cause`.
 *
 * Thrown as is by the low-level loaders ({@link ortRuntime},
 * {@link loadOrtRuntime}, the tensor helpers). Loading a model reports it the
 * way the web SDK does: `/vision` tasks and `OrtSession.create` reject with
 * the vision `ModelLoadError`, `TabularPredictor.create` with the tabular
 * `ModelLoadError`, each with this error as `cause`. `instanceof` follows that
 * `cause` chain, so `error instanceof OrtRuntimeUnavailableError` is `true` for
 * both wrappers too, and either check works for "the binary lacks the runtime".
 */
export class OrtRuntimeUnavailableError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'OrtRuntimeUnavailableError';
  }

  /**
   * Match a real instance, or an error whose `cause` chain holds one.
   *
   * Only this exact class widens the check; a subclass keeps the ordinary
   * prototype test.
   *
   * @param value The left operand of `instanceof`.
   * @returns Whether `value` reports a missing runtime.
   */
  static [Symbol.hasInstance](value: unknown): boolean {
    const isOwn = (candidate: unknown): boolean =>
      Function.prototype[Symbol.hasInstance].call(this, candidate);
    if (this !== OrtRuntimeUnavailableError) return isOwn(value);
    let current: unknown = value;
    for (let depth = 0; depth <= MAX_CAUSE_DEPTH; depth += 1) {
      if (isOwn(current)) return true;
      if (typeof current !== 'object' || current === null || !('cause' in current)) return false;
      current = (current as { cause?: unknown }).cause;
    }
    return false;
  }
}

let runtime: OrtRuntime | undefined;

/**
 * Build the shared unavailable error with installation instructions and the
 * original failure kept as `cause`.
 *
 * @param cause Underlying failure that prevented loading the runtime.
 * @returns An {@link OrtRuntimeUnavailableError} with the standard message.
 */
function unavailableError(cause: unknown): OrtRuntimeUnavailableError {
  return new OrtRuntimeUnavailableError(
    `On-device ONNX inference needs the optional peer dependency ${ORT_PACKAGE}. ` +
      `Install it with \`npx expo install ${ORT_PACKAGE}\`, add "${ORT_PACKAGE}" to the ` +
      '"plugins" of app.json, and run a development build (`npx expo run:android|ios` or ' +
      '`eas build --profile development`): Expo Go does not include its native module. ' +
      `Original error: ${cause instanceof Error ? cause.message : String(cause)}`,
    { cause },
  );
}

/**
 * Detect whether evaluating `onnxruntime-react-native` would fail fatally
 * under Metro because the native binding is missing from the binary.
 *
 * Under Metro (`globalThis.__r`), evaluating a module that throws calls
 * `ErrorUtils.reportFatalError` before `require` returns, bypassing our
 * `try/catch` (red screen in dev, crash in production). Outside Metro (e.g.
 * Jest), `try/catch` catches the error normally so mocked packages still work
 * without mocking `NativeModules`.
 *
 * @returns `true` only under Metro when neither `globalThis.OrtApi` nor
 *   `NativeModules.Onnxruntime` is present.
 */
function isNativeBindingMissing(): boolean {
  const globals = globalThis as { __r?: unknown; OrtApi?: unknown };
  return (
    typeof globals.__r === 'function' &&
    typeof globals.OrtApi === 'undefined' &&
    NativeModules.Onnxruntime == null
  );
}

/**
 * Load the runtime module, without caching a failure.
 *
 * @returns The module namespace.
 * @throws {OrtRuntimeUnavailableError} When the package or its native binding
 *   is missing.
 */
function requireRuntime(): OrtRuntime {
  if (isNativeBindingMissing()) {
    throw unavailableError(new Error('Native module Onnxruntime is not in this binary.'));
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('onnxruntime-react-native') as OrtRuntime | null | undefined;
    return assertRuntime(mod);
  } catch (error) {
    if (error instanceof OrtRuntimeUnavailableError) throw error;
    throw unavailableError(error);
  }
}

/**
 * Check that a loaded module looks like the runtime.
 *
 * @param mod What the require returned.
 * @returns The module, typed.
 * @throws {OrtRuntimeUnavailableError} When it lacks `InferenceSession` or `Tensor`.
 */
function assertRuntime(mod: OrtRuntime | null | undefined): OrtRuntime {
  if (
    mod === null ||
    mod === undefined ||
    typeof mod.InferenceSession?.create !== 'function' ||
    typeof mod.Tensor !== 'function'
  ) {
    throw new OrtRuntimeUnavailableError(
      `${ORT_PACKAGE} loaded but does not expose InferenceSession and Tensor; ` +
        'check that the installed version matches the SDK peer range.',
    );
  }
  return mod;
}

/**
 * The runtime, loaded on first use and cached after.
 *
 * Synchronous because building a tensor is synchronous. A failed load is not
 * cached, so installing the binding and reloading the JS bundle is enough to
 * recover.
 *
 * @returns The `onnxruntime-react-native` namespace.
 * @throws {OrtRuntimeUnavailableError} When the package or its native binding
 *   is missing.
 */
export function ortRuntime(): OrtRuntime {
  runtime ??= requireRuntime();
  return runtime;
}

/**
 * Load `onnxruntime-react-native` once and return its namespace.
 *
 * Mirrors `loadOrtRuntime` of `tempest-react-sdk/vision`. Every session
 * creation goes through it, so code that only uses the tasks never calls it;
 * call it yourself to fail fast on a screen that is about to need inference.
 * Unlike the web, there is nothing to download: the promise only reports
 * whether the binding is present.
 *
 * @returns The runtime namespace.
 * @throws {OrtRuntimeUnavailableError} (as a rejection) When the package or its
 *   native binding is missing.
 */
export async function loadOrtRuntime(): Promise<OrtRuntime> {
  return ortRuntime();
}

/**
 * Whether the runtime can be loaded in this binary.
 *
 * Lets a screen hide an inference feature in Expo Go instead of showing an
 * error.
 *
 * @returns `true` when {@link ortRuntime} would succeed.
 */
export function isOrtRuntimeAvailable(): boolean {
  try {
    ortRuntime();
    return true;
  } catch {
    return false;
  }
}
