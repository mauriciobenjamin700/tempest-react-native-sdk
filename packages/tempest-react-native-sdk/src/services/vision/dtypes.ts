/**
 * Element-type helpers for model outputs.
 *
 * Ported from `tempest-react-sdk/vision` (`core/dtypes`), minus the float16
 * input path: Hermes has no `Float16Array`, so inputs are always `float32`.
 */

/** Element type of every tensor the tasks feed. */
export const DEFAULT_TENSOR_TYPE = 'float32';

/**
 * Read a tensor's values as a `Float32Array`.
 *
 * @param data A tensor's `data`, as the runtime returned it.
 * @returns The same values as a `Float32Array`. A float32 output is passed
 *   through untouched; anything else is copied once.
 */
export function asFloat32Array(data: unknown): Float32Array {
  if (data instanceof Float32Array) return data;
  return Float32Array.from(data as ArrayLike<number>);
}
