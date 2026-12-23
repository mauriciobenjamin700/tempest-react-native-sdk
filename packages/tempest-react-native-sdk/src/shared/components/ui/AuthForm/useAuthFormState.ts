import { useRef, useState } from 'react';

import { isAbortLikeError } from '../../../../services/http/errors';

import type { AuthSchema } from './authSchemas';
import type { AuthField } from './types';

function initialValues(fields: readonly AuthField[], overrides: object | undefined): Record<string, unknown> {
  const base: Record<string, unknown> = {};
  for (const field of fields) base[field.name] = field.type === 'checkbox' ? false : '';
  return { ...base, ...overrides };
}

function firstErrors(schema: AuthSchema<unknown>, values: Record<string, unknown>) {
  const result = schema.safeParse(values);
  const errors: Record<string, string> = {};
  if (!result.success) {
    for (const issue of result.error.issues) {
      const key = String(issue.path[0] ?? '');
      if (!(key in errors)) errors[key] = issue.message;
    }
  }
  return { result, errors };
}

/**
 * Whether a submit failure is a cancellation the form keeps quiet about: the
 * `/http` abort-like names (`AbortError`, `SessionSupersededError`,
 * `ResumableUploadSupersededError`, as on the web SDK) or a cancelled
 * `HttpError`, whose name is `RequestCancelledError`.
 *
 * @param error - The value thrown by `onSubmit`.
 * @returns `true` when no alert should be shown.
 */
function isAbortLike(error: unknown): boolean {
  if (isAbortLikeError(error)) return true;
  return typeof error === 'object' && error !== null && (error as { isCancelledError?: unknown }).isCancelledError === true;
}

function serverFields(error: unknown): Record<string, string> {
  if (typeof error !== 'object' || error === null) return {};
  const fields = (error as { fields?: unknown }).fields;
  if (typeof fields !== 'object' || fields === null) return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(fields)) {
    out[key] = Array.isArray(value) ? value.join(' ') : String(value);
  }
  return out;
}

/**
 * State machine of `AuthForm`: values, per-field errors (validated on submit,
 * then on every change), submit in flight, and the mapping of a thrown error
 * onto fields or the form alert. Aborts show nothing.
 *
 * Values are mirrored in a ref so several `setValue` calls in one tick (an
 * autofill filling e-mail and password together, a custom `render` field
 * calling `onChange` twice) all land instead of the last one winning.
 */
export function useAuthFormState({
  schema,
  fields,
  defaultValues,
  onSubmit,
  onError,
  fallbackError,
}: {
  schema: AuthSchema<unknown>;
  fields: readonly AuthField[];
  defaultValues?: object;
  onSubmit: (values: never) => Promise<void> | void;
  onError?: (error: unknown) => void;
  fallbackError: string;
}) {
  const [values, setValues] = useState(() => initialValues(fields, defaultValues));
  const latest = useRef(values);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const setValue = (name: string, value: unknown): void => {
    const next = { ...latest.current, [name]: value };
    latest.current = next;
    setValues(next);
    if (submitted) setErrors(firstErrors(schema, next).errors);
  };

  const submit = async (): Promise<void> => {
    if (submitting) return;
    setSubmitted(true);
    setFailure(null);
    const { result, errors: found } = firstErrors(schema, latest.current);
    setErrors(found);
    if (!result.success) return;
    setSubmitting(true);
    try {
      await (onSubmit as (values: unknown) => Promise<void> | void)(result.data);
    } catch (error) {
      const declared = new Set(fields.map((field) => field.name));
      const marked: Record<string, string> = {};
      const leftover: string[] = [];
      for (const [key, message] of Object.entries(serverFields(error))) {
        if (declared.has(key)) marked[key] = message;
        else leftover.push(message);
      }
      if (Object.keys(marked).length > 0) {
        setErrors((current) => ({ ...current, ...marked }));
        if (leftover.length > 0) setFailure(leftover.join(' '));
      } else if (!isAbortLike(error)) {
        setFailure(leftover.length > 0 ? leftover.join(' ') : fallbackError);
      }
      onError?.(error);
    } finally {
      setSubmitting(false);
    }
  };

  return { values, errors, submitting, failure, setValue, submit };
}
