import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useMemo, useRef } from 'react';

/** A value one URL parameter can hold. Its type is taken from the default. */
export type UrlStateValue = string | number | boolean;

/** The parameters a screen keeps in the URL, each with its default value. */
export type UrlStateDefaults = Record<string, UrlStateValue>;

/**
 * The state type `useUrlState` infers from its defaults: a boolean default is
 * widened to `boolean`. TypeScript keeps `false` as the literal type `false`
 * when inferring against a constraint that includes `boolean`, which would
 * make `set({ archived: true })` a type error. String and number literals are
 * already widened by inference, and an explicit union (`'asc' | 'desc'`) is
 * kept.
 */
export type UrlState<T extends UrlStateDefaults> = {
  [K in keyof T]: T[K] extends boolean ? boolean : T[K];
};

/** An edit to the URL state. `null`, or the key's default, removes the parameter. */
export type UrlStatePatch<T extends UrlStateDefaults> = {
  [K in keyof T]?: T[K] | null;
};

/** Options of {@link useUrlState} and of each write. */
export interface UrlStateWriteOptions {
  /**
   * Accepted for API parity and ignored: Expo Router's `setParams` always
   * updates the current entry in place (see {@link useUrlState}).
   */
  replace?: boolean;
}

/** What {@link useUrlState} returns. Same shape as `tempest-react-sdk`. */
export interface UseUrlStateResult<T extends UrlStateDefaults> {
  /** The parsed values, defaults filled in. Stable until the params change. */
  state: T;
  /** Merge a patch into the params. Writes of one tick land as one update. */
  set: (patch: UrlStatePatch<T>, options?: UrlStateWriteOptions) => void;
  /** Remove the given keys (all of them when omitted). */
  reset: (keys?: (keyof T)[], options?: UrlStateWriteOptions) => void;
}

/** The slice of the route-scoped navigation object `useUrlState` writes through. */
interface ParamsNavigation {
  setParams: (params: Record<string, string | undefined>) => void;
}

function parseValue(raw: string | undefined, fallback: UrlStateValue): UrlStateValue {
  if (raw === undefined) return fallback;
  if (typeof fallback === 'number') {
    const value = Number(raw);
    return raw.trim() !== '' && Number.isFinite(value) ? value : fallback;
  }
  if (typeof fallback === 'boolean') {
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return fallback;
  }
  return raw;
}

/**
 * Screen state kept in the route's search params (page, filters, sort), typed
 * by its defaults, on top of Expo Router's `useLocalSearchParams` and the
 * route-scoped `useNavigation().setParams`.
 *
 * Same API as the web SDK: values are parsed by the type of their default, a
 * value that does not parse falls back to it, a value equal to its default is
 * removed, unknown params are left untouched and writes made in one tick are
 * merged into a single update. Divergence: every write updates the current
 * screen in place, because pushing the same screen again on a native stack
 * would open a second copy of it; `replace` is therefore accepted and ignored.
 *
 * Reads and writes target the route the hook runs in, not the globally focused
 * one (`router.setParams` would write to the focused route), so a screen in a
 * background tab or a layout edits its own params. In a layout those are the
 * layout route's params, not the child screen's.
 *
 * @example
 * const { state, set } = useUrlState({ busca: '', pagina: 1 });
 * <Input value={state.busca} onChangeText={(busca) => set({ busca, pagina: null })} />
 *
 * The state is typed by the defaults with boolean literals widened (see
 * {@link UrlState}), so `useUrlState({ archived: false })` accepts
 * `set({ archived: true })` without a cast.
 *
 * @param defaults Every parameter the screen reads, with its default.
 * @param _options Kept for API parity (`replace` has no effect on native).
 * @returns The parsed state, `set` and `reset`.
 */
export function useUrlState<D extends UrlStateDefaults>(
  defaults: D,
  _options: UrlStateWriteOptions = {}
): UseUrlStateResult<UrlState<D>> {
  type T = UrlState<D>;
  const params = useLocalSearchParams<Record<string, string | string[]>>();
  const navigation = useNavigation<ParamsNavigation>();
  const defaultsKey = JSON.stringify(defaults);
  const pending = useRef<Record<string, string | undefined> | null>(null);

  const state = useMemo<T>(() => {
    const parsed = JSON.parse(defaultsKey) as T;
    const result: Record<string, UrlStateValue> = {};
    for (const [name, fallback] of Object.entries(parsed)) {
      const raw = params[name];
      result[name] = parseValue(Array.isArray(raw) ? raw[0] : raw, fallback);
    }
    return result as T;
  }, [params, defaultsKey]);

  const set = useCallback(
    (patch: UrlStatePatch<T>): void => {
      const parsedDefaults = JSON.parse(defaultsKey) as T;
      if (pending.current === null) {
        const batch: Record<string, string | undefined> = {};
        pending.current = batch;
        queueMicrotask(() => {
          pending.current = null;
          const changed = Object.entries(batch).some(([name, value]) => {
            const raw = params[name];
            return (Array.isArray(raw) ? raw[0] : raw) !== value;
          });
          if (changed) navigation.setParams(batch);
        });
      }
      const batch = pending.current;
      for (const [name, value] of Object.entries(patch)) {
        if (value === undefined) continue;
        batch[name] = value === null || value === parsedDefaults[name] ? undefined : String(value);
      }
    },
    [params, navigation, defaultsKey]
  );

  const reset = useCallback(
    (keys?: (keyof T)[]): void => {
      const names = keys ?? (Object.keys(JSON.parse(defaultsKey)) as (keyof T)[]);
      const patch = {} as UrlStatePatch<T>;
      for (const name of names) patch[name] = null;
      set(patch);
    },
    [set, defaultsKey]
  );

  return { state, set, reset };
}
