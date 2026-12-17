import { useSyncExternalStore } from 'react';

import { useFormContext } from './context';
import type { Control } from './createFormControl';
import { getPath } from './paths';
import { toFormState } from './state';
import type { FieldPath, FieldValues, FormState } from './types';

/**
 * Resolves the control from the argument or the nearest `FormProvider`.
 *
 * @param control - Explicit control, if any.
 * @returns The control.
 * @throws {Error} When neither is available.
 */
export function useResolvedControl<TValues extends FieldValues>(control?: Control<TValues>): Control<TValues> {
  const context = useFormContext<TValues>();
  const resolved = control ?? context?.control;
  if (!resolved) {
    throw new Error('No form to bind to: pass a `control` prop or mount a <FormProvider> above this component.');
  }
  return resolved;
}

/** Options of `useWatch`. */
export interface UseWatchProps<TValues extends FieldValues = FieldValues> {
  control?: Control<TValues>;
  name?: FieldPath<TValues>;
  defaultValue?: unknown;
}

/**
 * Subscribes to one field (or all values) and re-renders only when that
 * slice changes.
 *
 * @param props - Control, field name and fallback.
 * @returns The watched value.
 */
export function useWatch<TValues extends FieldValues = FieldValues>(props: UseWatchProps<TValues> = {}): unknown {
  const control = useResolvedControl(props.control);
  const read = (): unknown => {
    const values = control.getSnapshot().values;
    return props.name === undefined ? values : getPath(values, props.name);
  };
  const value = useSyncExternalStore(control.subscribe, read, read);
  return value === undefined ? props.defaultValue : value;
}

/** Options of `useFormState`. */
export interface UseFormStateProps<TValues extends FieldValues = FieldValues> {
  control?: Control<TValues>;
}

/**
 * Subscribes to the form-wide state (`errors`, `isDirty`, `isSubmitting`...)
 * without owning the form.
 *
 * @param props - The control (optional inside a `FormProvider`).
 * @returns The `formState`.
 */
export function useFormState<TValues extends FieldValues = FieldValues>(
  props: UseFormStateProps<TValues> = {}
): FormState<TValues> {
  const control = useResolvedControl(props.control);
  const snapshot = useSyncExternalStore(control.subscribe, control.getSnapshot, control.getSnapshot);
  return toFormState(snapshot);
}
