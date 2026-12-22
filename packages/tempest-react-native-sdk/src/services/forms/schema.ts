import { useForm, type UseFormReturn } from './form/useForm';
import type { FieldError, FieldErrors, FieldValues, Resolver, UseFormProps } from './form/types';

/** One issue as zod reports it (`path`, `message`, `code`). */
export interface ZodLikeIssue {
  readonly path: readonly PropertyKey[];
  readonly message: string;
  readonly code?: string;
}

/**
 * Any schema with zod's `safeParse` (zod 3 or 4). Structural on purpose: zod
 * is not a dependency of the native SDK, so the app brings its own copy.
 */
export interface ZodLikeSchema<TOutput = unknown> {
  safeParse: (
    value: unknown
  ) =>
    | { success: true; data: TOutput }
    | { success: false; error: { issues: readonly ZodLikeIssue[] } };
}

/** Parsed (output) type of a `ZodLikeSchema`. */
export type SchemaOutput<TSchema> = TSchema extends ZodLikeSchema<infer TOutput> ? TOutput : never;

/** Input type of a zod 4 (`_zod.input`) or zod 3 (`_input`) schema, else its output. */
export type SchemaInput<TSchema> = TSchema extends { _zod: { input: infer TInput } }
  ? TInput
  : TSchema extends { _input: infer TInput }
    ? TInput
    : SchemaOutput<TSchema>;

const define = (target: object, key: string, value: unknown): void => {
  Object.defineProperty(target, key, { value, enumerable: true, writable: true, configurable: true });
};

/**
 * Dotted path of an issue, `rootKey` for a schema-level issue (empty path).
 *
 * @param issue - The zod issue.
 * @param rootKey - Key of a schema-level issue.
 * @returns The error key.
 */
const issuePath = (issue: ZodLikeIssue, rootKey: string): string =>
  issue.path.length === 0 ? rootKey : issue.path.map(String).join('.');

/** Successful `validateForm` result. */
export interface ValidateFormSuccess<T> {
  success: true;
  data: T;
  errors: Record<string, string>;
}

/** Failed `validateForm` result. */
export interface ValidateFormFailure {
  success: false;
  errors: Record<string, string>;
}

/** Result of `validateForm`. */
export type ValidateFormResult<T> = ValidateFormSuccess<T> | ValidateFormFailure;

/**
 * Validates `values` against a zod schema and returns a per-field error map
 * keyed by dotted path (`"address.city"`); the first issue per path wins.
 * Keys are written as own properties so `constructor`/`__proto__` stay keys.
 * A schema-level issue (empty path, e.g. a `refine` on the object) is keyed
 * `"_root"`, as in the web SDK; `zodResolver` files it under `"root"` instead,
 * the key `setError` uses inside a form.
 *
 * @param schema - Schema with `safeParse`.
 * @param values - Raw values.
 * @returns `{ success, data?, errors }`.
 */
export function validateForm<TSchema extends ZodLikeSchema>(
  schema: TSchema,
  values: unknown
): ValidateFormResult<SchemaOutput<TSchema>> {
  const result = schema.safeParse(values);
  if (result.success) return { success: true, data: result.data as SchemaOutput<TSchema>, errors: {} };
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const path = issuePath(issue, '_root');
    if (!Object.prototype.hasOwnProperty.call(errors, path)) define(errors, path, issue.message);
  }
  return { success: false, errors };
}

/**
 * Adds one issue to the `types` of a field error, turning a repeated type into
 * an array of messages.
 *
 * @param error - The field error being built (first issue of its path).
 * @param type - The issue code.
 * @param message - The issue message.
 */
const addType = (error: FieldError, type: string, message: string): void => {
  const types = error.types ?? {};
  const current = Object.prototype.hasOwnProperty.call(types, type) ? types[type] : undefined;
  const next = current === undefined ? message : [...(Array.isArray(current) ? current : [String(current)]), message];
  define(types, type, next);
  error.types = types;
};

/**
 * `useForm` resolver built on a zod schema; the same shape as
 * `@hookform/resolvers/zod`. Honors `criteriaMode`: `firstError` (default)
 * keeps the first issue per path; `all` keeps the first issue as
 * `type`/`message` and lists every issue of the path in `types`, keyed by
 * code (an array when one code repeats), like react-hook-form. A
 * schema-level issue (empty path) is filed under `errors.root`, the same key
 * `setError('root', ...)` writes, so one `errors.root` shows both.
 * Divergence: the web SDK resolver uses `"_root"`.
 *
 * @param schema - Schema with `safeParse`.
 * @returns The resolver.
 */
export function zodResolver<TSchema extends ZodLikeSchema>(
  schema: TSchema
): Resolver<SchemaOutput<TSchema> & FieldValues> {
  type Values = SchemaOutput<TSchema> & FieldValues;
  return async (values, _context, options) => {
    const result = schema.safeParse(values);
    if (result.success) return { values: result.data as Values, errors: {} };
    const errors: Record<string, FieldError> = {};
    const all = options.criteriaMode === 'all';
    for (const issue of result.error.issues) {
      const path = issuePath(issue, 'root');
      const type = issue.code ?? 'validate';
      if (!Object.prototype.hasOwnProperty.call(errors, path)) define(errors, path, { type, message: issue.message });
      if (all) addType(errors[path], type, issue.message);
    }
    return { values: {}, errors: errors as FieldErrors<Values> };
  };
}

/**
 * `useForm` with a zod resolver, typed from the schema. Divergence: the web
 * SDK splits input/output types; here `handleSubmit` receives the parsed
 * output at runtime, but the form is typed by the schema input
 * (`_zod.input` / `_input`) when available.
 *
 * @param schema - Schema with `safeParse`.
 * @param options - Everything `useForm` takes except `resolver`.
 * @returns The form API.
 */
export function useZodForm<
  TSchema extends ZodLikeSchema,
  TValues extends FieldValues = SchemaInput<TSchema> & FieldValues,
>(schema: TSchema, options: Omit<UseFormProps<NoInfer<TValues>>, 'resolver'> = {}): UseFormReturn<TValues> {
  return useForm<TValues>({ ...options, resolver: zodResolver(schema) as unknown as Resolver<TValues> });
}
