/**
 * React binding for {@link TabularPredictor}.
 *
 * Loading a model is async, cancellable, and has to be undone on unmount. The
 * hook owns that lifecycle so a component only deals with `status` and
 * `predict`. Ported from `tempest-react-sdk/tabular`; the cache is in memory
 * on React Native (see `cache`).
 *
 * The status is derived from which load settled last rather than set from the
 * effect, so a source or `reload()` change reads as `loading` in the very
 * render that caused it.
 */

import { useCallback, useEffect, useState } from 'react';

import { useLatestRef } from '../../shared/hooks/useLatestRef';
import { cacheOptionsFor, fetchModelBytes, type ModelCacheOptions } from './cache';
import { PredictorNotReadyError } from './exceptions';
import { isRemoteModel } from '../onnx/modelStore';
import { TabularPredictor } from './predictor';
import type {
  FeatureRow,
  TabularModelSource,
  TabularPrediction,
  TabularPredictorOptions,
} from './types';

/** The settled result of one load, tagged with what it was loaded for. */
interface LoadOutcome {
  readonly source: TabularModelSource;
  readonly attempt: number;
  readonly predictor: TabularPredictor | null;
  readonly error: Error | null;
}

/** Lifecycle of the model behind the hook. */
export type TabularPredictorStatus = 'idle' | 'loading' | 'ready' | 'error';

/** Options for {@link useTabularPredictor}. */
export interface UseTabularPredictorOptions extends TabularPredictorOptions {
  /**
   * Keep a URL model's bytes in memory, so a remount or `reload()` skips the
   * download. On by default when the source is an `http(s)` URL; ignored for
   * paths and bytes. Lasts until the JS bundle reloads.
   */
  readonly cache?: boolean | ModelCacheOptions;
}

/** What {@link useTabularPredictor} returns. */
export interface UseTabularPredictorResult {
  /** The loaded predictor, or `null` while loading or on error. */
  readonly predictor: TabularPredictor | null;
  /** Where the load is. */
  readonly status: TabularPredictorStatus;
  /** Why the load failed. */
  readonly error: Error | null;
  /** Whether the model is loaded and can answer. */
  readonly isReady: boolean;
  /**
   * Predict for a batch of rows.
   *
   * @throws {PredictorNotReadyError} When called before the model is ready —
   *   gate on `isReady`.
   */
  readonly predict: (rows: readonly FeatureRow[]) => Promise<TabularPrediction>;
  /** Load the model again, e.g. after a failure or a new version. */
  readonly reload: () => void;
}

/**
 * Load a tabular model and keep it for the component's lifetime.
 *
 * @example
 * ```tsx
 * function RiskWidget() {
 *   const { predict, isReady } = useTabularPredictor('https://example.com/risk-v3.onnx');
 *   const onPress = async () => {
 *     const { probabilities } = await predict([[1, 2, 3, 4]]);
 *     console.log(probabilities[0]?.[1]);
 *   };
 *   return <Button title="Score" disabled={!isReady} onPress={onPress} />;
 * }
 * ```
 *
 * @param source Model URL, local path or bytes. Pass `null` to hold off loading.
 * @param options Predictor options plus caching.
 * @returns The predictor, its status, and a `predict` bound to it.
 */
export function useTabularPredictor(
  source: TabularModelSource | null,
  options: UseTabularPredictorOptions = {},
): UseTabularPredictorResult {
  const [attempt, setAttempt] = useState(0);
  const [load, setLoad] = useState<LoadOutcome | null>(null);

  const optionsRef = useLatestRef(options);

  useEffect(() => {
    if (source === null) return;

    let cancelled = false;
    let loaded: TabularPredictor | null = null;

    void (async () => {
      try {
        const current = optionsRef.current;
        const cache = current.cache ?? true;
        const bytes =
          typeof source === 'string' && isRemoteModel(source) && cache !== false
            ? await fetchModelBytes(source, cacheOptionsFor(cache, current.requestInit))
            : source;
        const created = await TabularPredictor.create(bytes, {
          providers: current.providers,
          warmup: current.warmup,
          sessionOptions: current.sessionOptions,
          requestInit: current.requestInit,
        });
        loaded = created;
        if (cancelled) {
          await created.dispose();
          return;
        }
        setLoad({ source, attempt, predictor: created, error: null });
      } catch (caught) {
        if (cancelled) return;
        const error = caught instanceof Error ? caught : new Error(String(caught));
        setLoad({ source, attempt, predictor: null, error });
      }
    })();

    return () => {
      cancelled = true;
      const disposed = loaded;
      if (disposed !== null) {
        setLoad((previous) => (previous?.predictor === disposed ? null : previous));
        void disposed.dispose();
      }
    };
  }, [source, attempt, optionsRef]);

  const current = load !== null && load.source === source && load.attempt === attempt ? load : null;
  const predictor = current?.predictor ?? null;
  const error = current?.error ?? null;
  const status: TabularPredictorStatus =
    source === null ? 'idle' : current === null ? 'loading' : error !== null ? 'error' : 'ready';

  const predict = useCallback(
    async (rows: readonly FeatureRow[]): Promise<TabularPrediction> => {
      if (predictor === null) {
        throw new PredictorNotReadyError(
          'predict() was called before the model finished loading. Gate on `isReady`.',
        );
      }
      return await predictor.predict(rows);
    },
    [predictor],
  );

  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  return {
    predictor,
    status,
    error,
    isReady: status === 'ready' && predictor !== null,
    predict,
    reload,
  };
}
