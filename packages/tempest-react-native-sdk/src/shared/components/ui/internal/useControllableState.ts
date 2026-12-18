import { useState } from 'react';

/**
 * Resolves a value that may be controlled by the parent or owned internally,
 * mirroring the controlled/uncontrolled contract of the web SDK inputs.
 *
 * When `controlled` is not `undefined` the component is controlled: the
 * internal state is ignored and `setValue` only notifies `onChange`. Otherwise
 * the internal state starts at `defaultValue` and is updated before notifying.
 *
 * @param controlled - Value supplied by the parent, or `undefined` when uncontrolled.
 * @param defaultValue - Initial value for the uncontrolled mode.
 * @param onChange - Called with every next value, in both modes.
 * @returns The current value and a setter that honours the active mode.
 */
export function useControllableState<T>(
  controlled: T | undefined,
  defaultValue: T,
  onChange?: (value: T) => void
): [T, (next: T) => void] {
  const [internal, setInternal] = useState<T>(defaultValue);
  const isControlled = controlled !== undefined;
  const value = isControlled ? controlled : internal;

  function setValue(next: T): void {
    if (!isControlled) {
      setInternal(next);
    }
    onChange?.(next);
  }

  return [value, setValue];
}
