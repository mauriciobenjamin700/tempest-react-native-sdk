/**
 * Running a scikit-learn model on the device, offline.
 *
 * The model file is produced by `tempest-fastapi-sdk`'s
 * `export_sklearn_to_onnx`. Ported from `tempest-react-sdk/tabular` onto
 * `onnxruntime-react-native`, an optional peer dependency loaded on the first
 * `create` (a development build is required; Expo Go lacks the binding).
 *
 * The traps it handles are the web ones:
 *
 * - **int64 labels arrive as `bigint`.** Labels are converted to `number`.
 * - **Which output is which.** A classifier returns `label` and
 *   `probabilities`; a regressor returns a single `variable`. Outputs are
 *   matched by name, not position.
 * - **ZipMap outputs.** A probability output that is a sequence of maps is
 *   reported with the export flag that fixes it.
 *
 * Differences from the web: the default provider is `cpu` (there is no
 * `wasm`), a URL is downloaded by the SDK because the native runtime only
 * loads paths and bytes, and the WebGPU-build hint in
 * {@link UnsupportedGraphError} does not apply.
 */

import { asBytes, downloadModel, isRemoteModel } from '../onnx/modelStore';
import { ortRuntime } from '../onnx/runtime';
import type { OrtInferenceSession, OrtRuntime, OrtTensor } from '../onnx/types';
import {
  FeatureShapeError,
  InferenceError,
  ModelFetchError,
  ModelLoadError,
  UnsupportedGraphError,
} from './exceptions';
import type {
  FeatureRow,
  PredictedLabel,
  TabularModelSource,
  TabularPrediction,
  TabularPredictorInfo,
  TabularPredictorOptions,
} from './types';

/**
 * Execution providers used when the caller does not choose: the CPU provider,
 * which implements the `ai.onnx.ml` operators scikit-learn exports use.
 */
export const DEFAULT_TABULAR_PROVIDERS: readonly string[] = ['cpu'];

/** Output names that indicate predicted classes rather than scores. */
const LABEL_HINTS = ['label', 'class', 'variable', 'output'] as const;

/** Output names that indicate class scores. */
const PROBABILITY_HINTS = ['probabilit', 'score'] as const;

/** Largest plausible feature count; anything above is a dynamic-dim sentinel. */
const MAX_DECLARED_FEATURES = 1_000_000;

/**
 * Load the runtime, reporting a missing one as a load failure of this module.
 *
 * @returns The runtime.
 * @throws {@link ModelLoadError} When `onnxruntime-react-native` or its native
 *   binding is missing; the `OrtRuntimeUnavailableError` is the `cause`.
 */
function loadRuntime(): OrtRuntime {
  try {
    return ortRuntime();
  } catch (error) {
    throw new ModelLoadError(
      `${error instanceof Error ? error.message : String(error)} For a model with no runtime ` +
        'at all, export it with edge_pipeline(compact=True) and load it through CompactPredictor.',
      { cause: error },
    );
  }
}

/**
 * Pick the first output whose name contains one of `hints`.
 *
 * @param names Graph output names.
 * @param hints Lowercase substrings to look for.
 * @returns The matching name, or `null`.
 */
function matchOutput(names: readonly string[], hints: readonly string[]): string | null {
  for (const hint of hints) {
    const found = names.find((name) => name.toLowerCase().includes(hint));
    if (found !== undefined) return found;
  }
  return null;
}

/**
 * Whether an output name looks like a label rather than a score.
 *
 * @param name The graph output name.
 * @returns `true` when the name matches a known label convention.
 */
function isLabelName(name: string): boolean {
  const lowered = name.toLowerCase();
  return LABEL_HINTS.some((hint) => lowered.includes(hint));
}

/**
 * Read the declared feature count from the input metadata.
 *
 * A dynamic batch dimension is reported as a symbolic string, so only a sane
 * positive integer in the second position is trusted.
 *
 * @param session The loaded session.
 * @returns The feature count, or `null` when the graph does not declare one.
 */
function declaredFeatures(session: OrtInferenceSession): number | null {
  const metadata = session.inputMetadata?.[0];
  if (metadata === undefined || metadata.isTensor !== true) return null;
  const dimension = metadata.shape?.[1];
  if (typeof dimension !== 'number') return null;
  if (!Number.isInteger(dimension) || dimension <= 0) return null;
  return dimension > MAX_DECLARED_FEATURES ? null : dimension;
}

/**
 * Convert one raw label value into a JS-friendly label.
 *
 * @param value A tensor element: `bigint` for int64, `number` for float,
 *   `string` for a string-labelled classifier.
 * @returns The label as a number or string.
 */
function toLabel(value: unknown): PredictedLabel {
  if (typeof value === 'bigint') return Number(value);
  if (typeof value === 'number') return value;
  return String(value);
}

/**
 * Translate a session-creation failure into an error naming its cause.
 *
 * @param error Whatever the runtime threw.
 * @returns The error to surface.
 */
function asLoadError(error: unknown): Error {
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes('No Op registered')) {
    return new UnsupportedGraphError(
      "This runtime build has no kernels for the model's operators. scikit-learn exports use " +
        'the ai.onnx.ml domain; use the full onnxruntime-react-native package (not a reduced ' +
        `operator build) and the "cpu" provider. Original error: ${message}`,
      { cause: error },
    );
  }
  return new ModelLoadError(`Failed to load the model: ${message}`, { cause: error });
}

/**
 * Translate a run failure into an error naming its cause.
 *
 * @param error Whatever the runtime threw.
 * @returns The error to surface.
 */
function asRunError(error: unknown): Error {
  const message = error instanceof Error ? error.message : String(error);
  if (
    message.includes('non-tensor') ||
    message.includes("Can't access output tensor data") ||
    message.includes('Unsupported data type')
  ) {
    return new InferenceError(
      'The model has a non-tensor output, which the runtime cannot read. A scikit-learn ' +
        'export made with ZipMap enabled returns a sequence of maps per row — re-export with ' +
        `export_sklearn_to_onnx, which disables it. Original error: ${message}`,
      { cause: error },
    );
  }
  return new InferenceError(`Inference failed: ${message}`, { cause: error });
}

/**
 * Turn a source into what the runtime loads.
 *
 * @param source URL, path or bytes.
 * @param requestInit `fetch` options for a URL.
 * @returns A path, or bytes.
 * @throws {@link ModelFetchError} When a URL cannot be downloaded.
 */
async function resolveSource(
  source: TabularModelSource,
  requestInit: RequestInit | undefined,
): Promise<string | Uint8Array> {
  if (typeof source !== 'string') return asBytes(source);
  if (!isRemoteModel(source)) return source;
  try {
    return await downloadModel(source, requestInit);
  } catch (error) {
    throw new ModelFetchError(`Failed to download the model: ${source}`, { cause: error });
  }
}

/**
 * A loaded tabular model, ready to answer.
 *
 * @example
 * ```ts
 * const predictor = await TabularPredictor.create('https://example.com/classifier.onnx');
 * const { labels, probabilities } = await predictor.predict([[5.1, 3.5, 1.4, 0.2]]);
 * ```
 */
export class TabularPredictor {
  private constructor(
    private readonly runtime: OrtRuntime,
    private readonly session: OrtInferenceSession,
    public readonly info: TabularPredictorInfo,
  ) {}

  /**
   * Load a model and describe its graph.
   *
   * @param source An `http(s)` URL (downloaded, not cached — use
   *   `useTabularPredictor` or `fetchModelBytes` for caching), a local file
   *   path, or the model bytes.
   * @param options Providers, warm-up, `fetch` options for a URL and
   *   pass-through session options.
   * @returns The predictor.
   * @throws {@link ModelLoadError} When the runtime is missing or the model
   *   cannot be loaded.
   * @throws {@link UnsupportedGraphError} When the runtime lacks the model's operators.
   * @throws {@link ModelFetchError} When a URL cannot be downloaded.
   */
  static async create(
    source: TabularModelSource,
    options: TabularPredictorOptions = {},
  ): Promise<TabularPredictor> {
    const providers = options.providers ?? DEFAULT_TABULAR_PROVIDERS;
    const runtime = loadRuntime();
    const model = await resolveSource(source, options.requestInit);
    const sessionOptions = {
      ...(options.sessionOptions ?? {}),
      executionProviders: [...providers],
    };

    let session: OrtInferenceSession;
    try {
      session =
        typeof model === 'string'
          ? await runtime.InferenceSession.create(model, sessionOptions)
          : await runtime.InferenceSession.create(model, sessionOptions);
    } catch (error) {
      throw asLoadError(error);
    }

    const outputNames = [...session.outputNames];
    const probabilityOutput = matchOutput(outputNames, PROBABILITY_HINTS);
    const labelOutput =
      outputNames.find((name) => name !== probabilityOutput && isLabelName(name)) ??
      outputNames.find((name) => name !== probabilityOutput) ??
      (outputNames[0] as string);

    const predictor = new TabularPredictor(runtime, session, {
      inputName: session.inputNames[0] as string,
      numFeatures: declaredFeatures(session),
      outputNames,
      labelOutput,
      probabilityOutput,
      isClassifier: probabilityOutput !== null,
      providers,
    });

    if (options.warmup !== false) await predictor.warmup();
    return predictor;
  }

  /**
   * Run one throwaway inference so the first real call is not the slow one.
   *
   * Skipped when the graph does not declare a feature count. A failure is
   * ignored on purpose: the all-zero row can be rejected by a graph that
   * expects another dtype or a categorical encoding, which says nothing about
   * the real rows; the only cost is that the first real call pays the lazy
   * initialization it would have paid anyway.
   *
   * Spelled like `warmup()` of the `/vision` tasks and the `warmup` option.
   */
  async warmup(): Promise<void> {
    const features = this.info.numFeatures;
    if (features === null) return;
    try {
      await this.predict([new Array<number>(features).fill(0)]);
    } catch {
      return;
    }
  }

  /**
   * Alias of {@link warmup}, the spelling of the web SDK.
   *
   * @deprecated Use {@link warmup}, the spelling the `/vision` tasks and the
   *   `warmup` option use. Kept for source compatibility.
   */
  async warmUp(): Promise<void> {
    await this.warmup();
  }

  /**
   * Predict for a batch of rows.
   *
   * @param rows One array of feature values per row, in training column
   *   order. A single row is still wrapped: `[[...]]`.
   * @returns Labels, class scores when the model produces them, and the
   *   call's duration.
   * @throws {@link FeatureShapeError} When the batch is empty, ragged, or the
   *   wrong width.
   * @throws {@link InferenceError} When the session runs but its outputs
   *   cannot be read.
   */
  async predict(rows: readonly FeatureRow[]): Promise<TabularPrediction> {
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new FeatureShapeError('predict() needs at least one row, shaped [[f1, f2, ...]].');
    }
    const width = rows[0]?.length ?? 0;
    if (width === 0) throw new FeatureShapeError('The first row has no feature values.');
    const ragged = rows.findIndex((row) => row.length !== width);
    if (ragged !== -1) {
      throw new FeatureShapeError(
        `All rows must have the same width; row ${ragged} has ` +
          `${rows[ragged]?.length} values, expected ${width}.`,
      );
    }
    const expected = this.info.numFeatures;
    if (expected !== null && width !== expected) {
      throw new FeatureShapeError(`The model expects ${expected} features per row, got ${width}.`);
    }

    const flat = new Float32Array(rows.length * width);
    for (let index = 0; index < rows.length; index += 1) {
      flat.set(rows[index] as number[], index * width);
    }
    const tensor = new this.runtime.Tensor('float32', flat, [rows.length, width]);

    const started = performance.now();
    let outputs: Record<string, OrtTensor>;
    try {
      outputs = await this.session.run({ [this.info.inputName]: tensor });
    } catch (error) {
      throw asRunError(error);
    }
    const ms = performance.now() - started;

    const labelTensor = outputs[this.info.labelOutput];
    if (labelTensor?.data === undefined || labelTensor.data === null) {
      throw new InferenceError(`The model produced no readable "${this.info.labelOutput}" output.`);
    }
    const labels: PredictedLabel[] = Array.from(labelTensor.data as ArrayLike<unknown>, toLabel);

    const probabilities: number[][] = [];
    if (this.info.probabilityOutput !== null) {
      const scores = outputs[this.info.probabilityOutput];
      if (scores?.data !== undefined && scores.data !== null) {
        const values = Array.from(scores.data as ArrayLike<number>, Number);
        const classes = values.length / rows.length;
        for (let index = 0; index < rows.length; index += 1) {
          probabilities.push(values.slice(index * classes, (index + 1) * classes));
        }
      }
    }

    return { labels, probabilities, numRows: rows.length, ms };
  }

  /** Release the native session's memory. The predictor is unusable afterwards. */
  async dispose(): Promise<void> {
    await this.session.release();
  }
}
