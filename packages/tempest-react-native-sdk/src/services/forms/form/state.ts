import type { FieldErrors, FieldValues, FormState } from './types';

/** Internal snapshot the control publishes on every change. */
export interface FormSnapshot<TValues extends FieldValues = FieldValues> {
  values: TValues;
  defaultValues: TValues;
  errors: FieldErrors<TValues>;
  touchedFields: Partial<Record<string, boolean>>;
  dirtyFields: Partial<Record<string, boolean>>;
  isSubmitting: boolean;
  isSubmitted: boolean;
  isSubmitSuccessful: boolean;
  submitCount: number;
  isValidating: boolean;
}

/**
 * Builds the initial snapshot of a form.
 *
 * @param defaultValues - The starting values.
 * @returns A clean snapshot.
 */
export function initialSnapshot<TValues extends FieldValues>(defaultValues: TValues): FormSnapshot<TValues> {
  return {
    values: defaultValues,
    defaultValues,
    errors: {},
    touchedFields: {},
    dirtyFields: {},
    isSubmitting: false,
    isSubmitted: false,
    isSubmitSuccessful: false,
    submitCount: 0,
    isValidating: false,
  };
}

/**
 * Derives the public `formState` from a snapshot. `isValid` is "no error is
 * currently recorded" — react-hook-form validates eagerly to fill it; here it
 * reflects the last validation run.
 *
 * @param snapshot - The control snapshot.
 * @returns The `formState` object.
 */
export function toFormState<TValues extends FieldValues>(snapshot: FormSnapshot<TValues>): FormState<TValues> {
  return {
    errors: snapshot.errors,
    isDirty: Object.values(snapshot.dirtyFields).some(Boolean),
    dirtyFields: snapshot.dirtyFields,
    touchedFields: snapshot.touchedFields,
    isSubmitting: snapshot.isSubmitting,
    isSubmitted: snapshot.isSubmitted,
    isSubmitSuccessful: snapshot.isSubmitSuccessful,
    submitCount: snapshot.submitCount,
    isValid: Object.keys(snapshot.errors).length === 0,
    isValidating: snapshot.isValidating,
  };
}

/**
 * Returns a copy of a record without the keys equal to `path` or nested under it.
 *
 * @param record - The record keyed by dotted path.
 * @param path - The path to drop; `undefined` drops everything.
 * @returns The filtered copy.
 */
export function omitPath<T>(record: Partial<Record<string, T>>, path?: string): Partial<Record<string, T>> {
  if (path === undefined) return {};
  const next: Partial<Record<string, T>> = {};
  for (const [key, value] of Object.entries(record)) {
    if (key !== path && !key.startsWith(`${path}.`)) next[key] = value;
  }
  return next;
}
