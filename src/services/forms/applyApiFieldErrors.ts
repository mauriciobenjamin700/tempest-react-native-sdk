import { isApiError } from '@/services/http';

import type { FieldError } from './form/types';

/** The two `useForm` methods `applyApiFieldErrors` needs. */
export interface ApiFieldErrorsTarget {
  setError: (name: never, error: FieldError, options?: { shouldFocus?: boolean }) => void;
  getValues: (name: never) => unknown;
}

/** Options of `applyApiFieldErrors`. */
export interface ApplyApiFieldErrorsOptions {
  /** Names this form renders. Default: every name whose value is not `undefined`. */
  fields?: Iterable<string>;
  /** Focus the first marked field. Default `true`. */
  focus?: boolean;
}

/** What `applyApiFieldErrors` did with `error.fields`. */
export interface ApplyApiFieldErrorsResult {
  marked: string[];
  unmatched: Record<string, string>;
}

/**
 * Copies the per-field messages of an API rejection (`ApiError.fields`) onto
 * the form; names the form does not render come back in `unmatched`. Any
 * other error marks nothing.
 *
 * @param form - The form (or anything with `setError` + `getValues`).
 * @param error - Whatever the request threw.
 * @param options - Field names and focus behavior.
 * @returns Marked names and unmatched messages.
 */
export function applyApiFieldErrors(
  form: ApiFieldErrorsTarget,
  error: unknown,
  options: ApplyApiFieldErrorsOptions = {}
): ApplyApiFieldErrorsResult {
  const result: ApplyApiFieldErrorsResult = { marked: [], unmatched: {} };
  if (!isApiError(error) || !error.fields) return result;
  const { fields, focus = true } = options;
  const names = fields === undefined ? null : new Set(fields);
  for (const [name, message] of Object.entries(error.fields)) {
    const known = names ? names.has(name) : form.getValues(name as never) !== undefined;
    if (!known) {
      Object.defineProperty(result.unmatched, name, { value: message, enumerable: true, writable: true, configurable: true });
      continue;
    }
    form.setError(name as never, { type: 'server', message }, { shouldFocus: focus && result.marked.length === 0 });
    result.marked.push(name);
  }
  return result;
}
