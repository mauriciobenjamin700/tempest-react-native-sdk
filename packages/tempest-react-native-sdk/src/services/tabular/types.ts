/**
 * Types for on-device inference over tabular models exported from scikit-learn.
 */

/**
 * A model: an `http(s)` URL (downloaded), a local file path or `file://` URI
 * (`TabularPredictor` only; `CompactPredictor` fetches strings), or its bytes.
 */
export type TabularModelSource = string | ArrayBufferLike | Uint8Array;

/** One row of feature values, in the column order the model was trained on. */
export type FeatureRow = readonly number[];

/**
 * A predicted class label.
 *
 * scikit-learn classifiers export an int64 label tensor, which ONNX Runtime
 * surfaces as `bigint`. Those are converted to `number` — a class index
 * never approaches `Number.MAX_SAFE_INTEGER`, and leaving `bigint` in the
 * result would break `JSON.stringify` and every `=== 1` comparison a caller
 * writes. A model trained on string labels keeps them as strings.
 */
export type PredictedLabel = number | string;

/** One batch of predictions. */
export interface TabularPrediction {
  /** Predicted class or regressed value per row. */
  readonly labels: readonly PredictedLabel[];
  /** Class scores per row; empty for a regressor. */
  readonly probabilities: readonly (readonly number[])[];
  /** Rows predicted. */
  readonly numRows: number;
  /** Wall-clock inference duration in milliseconds. */
  readonly ms: number;
}

/** What a loaded predictor is, and how it is configured. */
export interface TabularPredictorInfo {
  /** Graph input name. Not a constant: exporters choose it. */
  readonly inputName: string;
  /** Features per row, or `null` when the graph does not declare it. */
  readonly numFeatures: number | null;
  /** Every graph output, in order. */
  readonly outputNames: readonly string[];
  /** The output holding predicted classes or regressed values. */
  readonly labelOutput: string;
  /** The output holding class scores, when the graph produces them. */
  readonly probabilityOutput: string | null;
  /** Whether a score output was found. */
  readonly isClassifier: boolean;
  /** Execution providers actually in use. */
  readonly providers: readonly string[];
}

/** Options for `TabularPredictor.create`. */
export interface TabularPredictorOptions {
  /**
   * Execution providers in preference order. Defaults to `["cpu"]`: the
   * scikit-learn operators (`ai.onnx.ml`: `TreeEnsembleClassifier`,
   * `LinearClassifier`, `Scaler`) run on the CPU provider of every build.
   * The web default is `["wasm"]`, a name React Native does not have.
   */
  readonly providers?: readonly string[];
  /**
   * Run one throwaway inference at creation, so the first real prediction
   * does not pay for allocation and kernel selection. Default `true`; pass
   * `false` to skip it.
   */
  readonly warmup?: boolean;
  /** Session options forwarded verbatim to `InferenceSession.create`. */
  readonly sessionOptions?: Record<string, unknown>;
  /**
   * `fetch` options (headers, credentials) used when the source is an
   * `http(s)` URL, for a model behind an authenticated endpoint. Ignored for
   * paths and bytes.
   */
  readonly requestInit?: RequestInit;
}
