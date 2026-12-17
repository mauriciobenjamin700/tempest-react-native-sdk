/**
 * Types for on-device inference over tabular models exported from scikit-learn.
 */

/** A model as a URL or as its bytes. */
export type TabularModelSource = string | ArrayBufferLike | Uint8Array;

/** One row of feature values, in the column order the model was trained on. */
export type FeatureRow = readonly number[];

/**
 * A predicted class label.
 *
 * scikit-learn classifiers export an int64 label tensor, which ONNX Runtime
 * Web surfaces as `bigint`. Those are converted to `number` — a class index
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
