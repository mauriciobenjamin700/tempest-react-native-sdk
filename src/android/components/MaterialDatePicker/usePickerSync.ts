import { useRef, useState } from 'react';

import { type MaterialDatePickerMode, toPickerInitialDate } from './dateValue';

type SyncState = {
  initial: string;
  emitted: string;
  generation: number;
};

/** Result of {@link usePickerSync}. */
export type PickerSync = {
  /** React `key` of the Compose picker; changes to remount it on `initial`. */
  key: string;
  /** `initialDate` ISO string for the mounted picker, or `null`. */
  initialDate: string | null;
  /**
   * Filters a value formatted from a native pick. Returns `true` when it is a
   * real change to forward to `onChange`.
   */
  accept: (next: string) => boolean;
};

/**
 * Keeps the uncontrolled Compose picker in step with the controlled `value`.
 *
 * Remounts (new `key`) whenever `value` differs from the last value the
 * picker emitted, so any parent change, including a reset to the original
 * value or a rejected pick, shows on screen. The Kotlin picker reports its
 * selection once on every mount (`LaunchedEffect`); `accept` drops that echo
 * when it repeats the current value, and drops the first event of a mount
 * with an empty value, where Kotlin falls back to "now" and would otherwise
 * fill the field by itself.
 *
 * @param value - Controlled field value.
 * @param mode - Picker mode.
 * @returns {@link PickerSync}.
 */
export function usePickerSync(value: string, mode: MaterialDatePickerMode): PickerSync {
  const [sync, setSync] = useState<SyncState>({ initial: value, emitted: value, generation: 0 });
  const settledKey = useRef<string | null>(null);
  let current = sync;
  if (value !== sync.emitted) {
    current = { initial: value, emitted: value, generation: sync.generation + 1 };
    setSync(current);
  }
  const key = `${mode}:${current.generation}`;
  const initialDate = toPickerInitialDate(current.initial, mode);

  const accept = (next: string): boolean => {
    const firstEvent = settledKey.current !== key;
    settledKey.current = key;
    if ((firstEvent && initialDate === null) || next === current.emitted) {
      return false;
    }
    setSync((state) => ({ ...state, emitted: next }));
    return true;
  };

  return { key, initialDate, accept };
}
