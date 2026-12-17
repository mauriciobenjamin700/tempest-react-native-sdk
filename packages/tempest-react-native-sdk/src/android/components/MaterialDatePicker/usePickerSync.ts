import { useState } from 'react';

import { type MaterialDatePickerMode, normalizeFieldValue, toPickerInitialDate } from './dateValue';

type SyncState = {
  initial: string;
  emitted: string;
  generation: number;
};

/** Result of {@link usePickerSync}. */
export type PickerSync = {
  /** React `key` of the Compose picker; changes to remount it on `initial`. */
  key: string;
  /**
   * `initialDate` ISO string for the mounted picker, or `null` when the value
   * is empty or malformed (the picker is then not mounted).
   */
  initialDate: string | null;
  /**
   * Filters a value formatted from a native pick. Returns `true` when it is a
   * real change to forward to `onChange`. When `disabled`, a change is never
   * forwarded: the picker is remounted on the current value instead.
   */
  accept: (next: string, disabled?: boolean) => boolean;
};

/**
 * Keeps the uncontrolled Compose picker in step with the controlled `value`.
 *
 * Remounts (new `key`) whenever `value` differs from the last value the
 * picker emitted, so any parent change, including a reset to the original
 * value or a rejected pick, shows on screen. The Kotlin picker reports its
 * selection on every mount (`LaunchedEffect`); since it is only mounted on a
 * parseable value, that echo always repeats the current value (normalized to
 * `HH:mm` in `time` mode) and `accept` drops it by equality. No event is
 * dropped by position, so a lost or late echo can never swallow a real pick. A
 * pick made while disabled (pointer events are off, but TalkBack actions still
 * reach Compose) bumps the `key` so the picker snaps back to the value.
 *
 * @param value - Controlled field value.
 * @param mode - Picker mode.
 * @returns {@link PickerSync}.
 */
export function usePickerSync(value: string, mode: MaterialDatePickerMode): PickerSync {
  const [sync, setSync] = useState<SyncState>({
    initial: value,
    emitted: value,
    generation: 0,
  });
  let current = sync;
  if (value !== sync.emitted) {
    current = {
      initial: value,
      emitted: value,
      generation: sync.generation + 1,
    };
    setSync(current);
  }

  const accept = (next: string, disabled = false): boolean => {
    if (next === normalizeFieldValue(current.emitted, mode)) {
      return false;
    }
    if (disabled) {
      setSync((state) => ({
        ...state,
        initial: state.emitted,
        generation: state.generation + 1,
      }));
      return false;
    }
    setSync((state) => ({ ...state, emitted: next }));
    return true;
  };

  return {
    key: `${mode}:${current.generation}`,
    initialDate: toPickerInitialDate(current.initial, mode),
    accept,
  };
}
