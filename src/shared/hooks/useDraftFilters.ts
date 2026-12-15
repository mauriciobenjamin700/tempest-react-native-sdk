import { useCallback, useRef, useState } from 'react';

import { deepEqual } from './deepEqual';
import { useLatestRef } from './useLatestRef';

/** An edit to the draft: a partial object merged over it, or an updater. */
export type DraftFiltersPatch<T> = Partial<T> | ((draft: T) => T);

/** Options for {@link useDraftFilters}. */
export interface UseDraftFiltersOptions<T> {
  /**
   * Called with the applied value on every `apply()` and `clear()`; the
   * place to reset a page number you keep yourself.
   */
  onApply?: (applied: T) => void;
  /** Equality behind `isDirty` and the stable `applied`. Structural by default. */
  isEqual?: (a: T, b: T) => boolean;
}

/** Value returned by {@link useDraftFilters}. */
export interface UseDraftFiltersResult<T> {
  /** What the filter controls edit. Changes on every keystroke. */
  draft: T;
  /**
   * What the query reads. Changes only on `apply()` / `clear()` and keeps its
   * reference when the applied value equals the current one.
   */
  applied: T;
  /** Whether the draft differs from what is applied. */
  isDirty: boolean;
  /** Edits the draft (partial merge or updater). Never applies. */
  set: (patch: DraftFiltersPatch<T>) => void;
  /** Publishes the draft; with a patch, merges it and publishes in one call. */
  apply: (patch?: DraftFiltersPatch<T>) => void;
  /** Resets the draft and the applied value to the initial one, together. */
  clear: () => void;
  /** Drops the draft back to `applied` without publishing (`onApply` does not run). */
  discard: () => void;
}

interface DraftFiltersState<T> {
  draft: T;
  applied: T;
}

function patchDraft<T>(draft: T, patch: DraftFiltersPatch<T>): T {
  return typeof patch === 'function' ? patch(draft) : { ...draft, ...patch };
}

/**
 * Draft vs applied state for a server-side filter: the controls edit a draft
 * freely, and the query only sees it when the user applies.
 *
 * Clearing moves both halves together; `apply(patch)` computes the next draft
 * from a ref every call keeps current, so "filter by this code" never reads a
 * stale draft; `applied` keeps its reference while nothing new is applied, so
 * it can sit in a query key. There is no effect: applying happens inside the
 * event that asked for it. A filter sheet uses `discard()` on cancel/open.
 *
 * Like `useState`, `initial` is read on the first render only. Same API as
 * the web SDK's `useDraftFilters`.
 *
 * @param initial The empty filter form.
 * @param options `onApply` and `isEqual`.
 * @returns The draft, the applied value and the gestures between them.
 */
export function useDraftFilters<T extends object>(
  initial: T,
  options: UseDraftFiltersOptions<T> = {}
): UseDraftFiltersResult<T> {
  const [state, setState] = useState<DraftFiltersState<T>>(() => ({
    draft: initial,
    applied: initial,
  }));
  const initialRef = useRef<T>(state.applied);
  const stateRef = useRef<DraftFiltersState<T>>(state);
  const optionsRef = useLatestRef(options);

  const equal = useCallback(
    (a: T, b: T) => (optionsRef.current.isEqual ?? deepEqual)(a, b),
    [optionsRef]
  );

  const commit = useCallback((next: DraftFiltersState<T>) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const set = useCallback(
    (patch: DraftFiltersPatch<T>) => {
      const current = stateRef.current;
      commit({ draft: patchDraft(current.draft, patch), applied: current.applied });
    },
    [commit]
  );

  const publish = useCallback(
    (next: T) => {
      const current = stateRef.current;
      const applied = equal(next, current.applied) ? current.applied : next;
      commit({ draft: next, applied });
      optionsRef.current.onApply?.(applied);
    },
    [commit, equal, optionsRef]
  );

  const apply = useCallback(
    (patch?: DraftFiltersPatch<T>) => {
      const draft = stateRef.current.draft;
      publish(patch === undefined ? draft : patchDraft(draft, patch));
    },
    [publish]
  );

  const clear = useCallback(() => publish(initialRef.current), [publish]);

  const discard = useCallback(() => {
    const current = stateRef.current;
    if (current.draft === current.applied) return;
    commit({ draft: current.applied, applied: current.applied });
  }, [commit]);

  return {
    draft: state.draft,
    applied: state.applied,
    isDirty: !(options.isEqual ?? deepEqual)(state.draft, state.applied),
    set,
    apply,
    clear,
    discard,
  };
}
