/**
 * Thin wrapper around the `onnxruntime-react-native` `InferenceSession`, with
 * typed shapes and the model's metadata map.
 *
 * Mirrors `OrtSession` of `tempest-react-sdk/vision`. What differs on React
 * Native, and why:
 *
 * - **Sources.** The runtime loads a local file path or bytes; it does not
 *   download. An `http(s)` URL is fetched here; any other string is a path.
 * - **Providers.** The names are the native ones (`cpu`, `xnnpack`, `coreml`,
 *   `nnapi`), not `webgpu`/`wasm`, and there is no capability probe or WebGPU
 *   fallback: the runtime rejects an unsupported provider when the session is
 *   created, which surfaces as a {@link ModelLoadError}.
 * - **Cache.** `cache` keeps the downloaded bytes in memory for the life of
 *   the JS bundle (there is no Cache Storage). See `modelStore`.
 * - **Inputs.** Feeds are built as `float32`; a half-precision export is not
 *   supported (Hermes has no `Float16Array`). Export the model in float32.
 */

import {
  asBytes,
  downloadModel,
  isRemoteModel,
  readCachedModel,
  writeCachedModel,
} from '../onnx/modelStore';
import { ortRuntime } from '../onnx/runtime';
import type { OrtInferenceSession, OrtRuntime, OrtTensor } from '../onnx/types';
import { InferenceError, ModelLoadError } from './exceptions';
import { type DeclaredShape, declaredShapesFrom } from './graph';
import { readModelMetadata } from './metadata';

/**
 * Anything {@link OrtSession.create} accepts.
 *
 * - An `http://` / `https://` URL: downloaded, then loaded from bytes.
 * - Any other string: a local file path or `file://` URI, handed to the
 *   runtime as is (for a bundled model, resolve it with `expo-asset` and pass
 *   `asset.localUri`).
 * - Bytes.
 */
export type ModelSource = string | ArrayBufferLike | Uint8Array;

/**
 * One execution provider: its name, or the runtime's config object for it.
 *
 * Names on React Native: `"cpu"`, `"xnnpack"`, `"coreml"` (iOS), `"nnapi"`
 * (Android). The object form passes provider options through untouched, e.g.
 * `{ name: "coreml", useCPUOnly: false }`.
 */
export type ProviderSpec = string | { readonly name: string; readonly [option: string]: unknown };

/**
 * Providers used when the caller does not choose: the CPU provider, which
 * every build of the runtime has and which runs every operator.
 */
export const DEFAULT_PROVIDERS: readonly ProviderSpec[] = ['cpu'];

/** Cache bucket used when {@link OrtSessionOptions.cache} is `true`. */
export const DEFAULT_MODEL_CACHE = 'ort-vision-sdk-models';

/**
 * Metadata key a model gets from the Python SDK's `optimize_model`. Read to
 * skip re-optimizing a graph that was already optimized offline.
 */
export const GRAPH_OPTIMIZATION_KEY = 'ovs.graph_optimization';

/** Metadata key a model gets from the Python SDK's `quantize_model`. */
export const QUANTIZATION_KEY = 'ovs.quantization';

/** Options shared by every task's `create`. */
export interface OrtSessionOptions {
  /** Execution providers in preference order. Defaults to {@link DEFAULT_PROVIDERS}. */
  readonly providers?: readonly ProviderSpec[];
  /**
   * Keep a URL model's bytes in memory, so a later `create` with the same URL
   * skips the download. `true` uses {@link DEFAULT_MODEL_CACHE}; a string names
   * the bucket. Defaults to `false`. Ignored for paths and bytes. The cache
   * does not survive a reload of the JS bundle.
   */
  readonly cache?: boolean | string;
  /** Session options forwarded to `InferenceSession.create`. */
  readonly sessionOptions?: Readonly<Record<string, unknown>>;
  /**
   * Whether to read the model's custom metadata map (`names`, `task`,
   * `imgsz`) out of its bytes. Defaults to `true`. Only possible when the
   * bytes pass through the SDK (a URL or bytes); a file path yields an empty
   * map unless {@link metadata} is given. A `Classifier` loaded that way with
   * `normalization: "auto"` falls back to `"imagenet"` and says so once with
   * `console.warn` in development builds.
   */
  readonly readMetadata?: boolean;
  /**
   * The model's metadata map, supplied by the caller. React Native only: use
   * it for a model loaded from a file path, whose map cannot be read, so tasks
   * can still resolve class names and normalization from it. Entries here win
   * over the ones read from the bytes.
   */
  readonly metadata?: Readonly<Record<string, string>>;
  /** `fetch` options used when the model is a URL. */
  readonly requestInit?: RequestInit;
}

/**
 * Name of a provider spec.
 *
 * @param spec The provider.
 * @returns Its name.
 */
function providerName(spec: ProviderSpec): string {
  return typeof spec === 'string' ? spec : spec.name;
}

/**
 * Turn a source into what the runtime loads: a path or bytes.
 *
 * @param model The source handed to `create`.
 * @param cacheName Bucket to read and fill, or `null`.
 * @param requestInit `fetch` options.
 * @returns The path, or the bytes.
 * @throws {ModelLoadError} When a URL cannot be downloaded.
 */
async function resolveSource(
  model: ModelSource,
  cacheName: string | null,
  requestInit: RequestInit | undefined,
): Promise<string | Uint8Array> {
  if (typeof model !== 'string') return asBytes(model);
  if (!isRemoteModel(model)) return model;
  const cached = cacheName === null ? undefined : readCachedModel(cacheName, model);
  if (cached !== undefined) return cached;
  let bytes: Uint8Array;
  try {
    bytes = await downloadModel(model, requestInit);
  } catch (error) {
    throw new ModelLoadError(
      `Could not download the model from ${model}: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
  if (cacheName !== null) writeCachedModel(cacheName, model, bytes);
  return bytes;
}

/**
 * Load the runtime, reporting a missing one as a load failure of this module.
 *
 * Same contract as `/tabular` and as the web SDK: loading a model without the
 * runtime is a {@link ModelLoadError}. The original message, which names the
 * fix, is kept.
 *
 * @returns The runtime.
 * @throws {ModelLoadError} When `onnxruntime-react-native` or its native
 *   binding is missing; the `OrtRuntimeUnavailableError` is the `cause`.
 */
function loadRuntime(): OrtRuntime {
  try {
    return ortRuntime();
  } catch (error) {
    throw new ModelLoadError(error instanceof Error ? error.message : String(error), {
      cause: error,
    });
  }
}

/**
 * A loaded ONNX model.
 *
 * Tasks own one each; build one directly to drive a model none of the tasks
 * describes.
 *
 * @example
 * ```ts
 * const session = await OrtSession.create('https://example.com/model.onnx');
 * const input = session.tensor(new Float32Array(3 * 224 * 224), [1, 3, 224, 224]);
 * const outputs = await session.run({ [session.inputName]: input });
 * ```
 */
export class OrtSession {
  private _runQueue: Promise<unknown> = Promise.resolve();

  private constructor(
    private readonly _session: OrtInferenceSession,
    private readonly _providers: readonly string[],
    private readonly _metadata: Readonly<Record<string, string>>,
  ) {}

  /**
   * Load a model.
   *
   * @param model URL, local path or bytes — see {@link ModelSource}.
   * @param options Providers, cache, metadata and session options.
   * @returns The session.
   * @throws {ModelLoadError} When the model cannot be downloaded or loaded,
   *   or when `onnxruntime-react-native` or its native binding is missing — then
   *   with the `OrtRuntimeUnavailableError` as `cause`, and matching
   *   `instanceof OrtRuntimeUnavailableError`.
   */
  static async create(model: ModelSource, options: OrtSessionOptions = {}): Promise<OrtSession> {
    const runtime = loadRuntime();
    const cacheName =
      options.cache === true ? DEFAULT_MODEL_CACHE : options.cache ? options.cache : null;
    const source = await resolveSource(model, cacheName, options.requestInit);
    const read =
      options.readMetadata !== false && typeof source !== 'string' ? readModelMetadata(source) : {};
    const metadata = { ...read, ...(options.metadata ?? {}) };

    const specs = options.providers ?? DEFAULT_PROVIDERS;
    const preOptimized =
      metadata[GRAPH_OPTIMIZATION_KEY] !== undefined &&
      options.sessionOptions?.graphOptimizationLevel === undefined;
    const sessionOptions: Record<string, unknown> = {
      ...(preOptimized ? { graphOptimizationLevel: 'disabled' } : {}),
      ...(options.sessionOptions ?? {}),
      executionProviders: [...specs],
    };

    let session: OrtInferenceSession;
    try {
      session =
        typeof source === 'string'
          ? await runtime.InferenceSession.create(source, sessionOptions)
          : await runtime.InferenceSession.create(source, sessionOptions);
    } catch (error) {
      throw new ModelLoadError(
        `Failed to load ONNX model: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      );
    }
    return new OrtSession(session, specs.map(providerName), metadata);
  }

  /** Execution providers the session was created with, by name. */
  get providers(): readonly string[] {
    return this._providers;
  }

  /** Every graph input name, in order. */
  get inputNames(): readonly string[] {
    return this._session.inputNames;
  }

  /**
   * The first input's name — the image, for every task.
   *
   * @throws {InferenceError} When the graph has no inputs.
   */
  get inputName(): string {
    const name = this._session.inputNames[0];
    if (name === undefined) throw new InferenceError('Model has no inputs.');
    return name;
  }

  /** Every graph output name, in order. */
  get outputNames(): readonly string[] {
    return this._session.outputNames;
  }

  /** Declared input shapes, dynamic axes as `null`. */
  get inputShapes(): readonly DeclaredShape[] {
    return declaredShapesFrom(this._session.inputMetadata);
  }

  /** Declared shape of the first input, or `[]` when unknown. */
  get inputShape(): DeclaredShape {
    return this.inputShapes[0] ?? [];
  }

  /** Declared output shapes, dynamic axes as `null`. */
  get outputShapes(): readonly DeclaredShape[] {
    return declaredShapesFrom(this._session.outputMetadata);
  }

  /** Declared shape of the first output, or `[]` when unknown. */
  get outputShape(): DeclaredShape {
    return this.outputShapes[0] ?? [];
  }

  /** The model's custom metadata map (read from the bytes, plus `options.metadata`). */
  get metadata(): Readonly<Record<string, string>> {
    return this._metadata;
  }

  /** The underlying runtime session, for anything this wrapper does not cover. */
  get raw(): OrtInferenceSession {
    return this._session;
  }

  /**
   * Build a `float32` tensor with the runtime this session was loaded with.
   *
   * @param data Flat values, row-major.
   * @param dims Shape.
   * @returns The tensor.
   */
  tensor(data: Float32Array, dims: readonly number[]): OrtTensor {
    return new (ortRuntime().Tensor)('float32', data, dims);
  }

  /**
   * Run the model.
   *
   * Runs are queued: a second call waits for the first to settle, so a camera
   * loop that fires faster than the model answers never has two runs of the
   * same session in flight.
   *
   * @param feeds Input name to tensor.
   * @returns Output name to tensor.
   * @throws {InferenceError} When the runtime rejects the run.
   */
  run(feeds: Record<string, OrtTensor>): Promise<Record<string, OrtTensor>> {
    const turn = this._runQueue.then(() => this._runNow(feeds));
    this._runQueue = turn.catch(() => undefined);
    return turn;
  }

  /**
   * Free the native session. The session is unusable afterwards.
   */
  async release(): Promise<void> {
    await this._session.release().catch(() => undefined);
  }

  /**
   * Run immediately, translating failures.
   *
   * @param feeds Input name to tensor.
   * @returns Output name to tensor.
   */
  private async _runNow(feeds: Record<string, OrtTensor>): Promise<Record<string, OrtTensor>> {
    try {
      return await this._session.run(feeds);
    } catch (error) {
      throw new InferenceError(
        `Inference failed: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      );
    }
  }
}
