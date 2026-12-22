/** Plain values object handled by `useForm`. */
export type FieldValues = Record<string, unknown>;

/** Dotted path of a field (`"email"`, `"address.city"`, `"items.0.price"`). */
export type FieldPath<TValues extends FieldValues = FieldValues> = Extract<keyof TValues, string> | (string & {});

/** Alias kept for parity with react-hook-form's `Path`. */
export type Path<TValues extends FieldValues = FieldValues> = FieldPath<TValues>;

/**
 * Every failing criterion of a field, by type, as react-hook-form's
 * `MultipleFieldErrors`: one message per type, or an array when the same type
 * failed more than once (several zod `custom` refinements, for instance).
 */
export type MultipleFieldErrors = Record<string, string | string[] | boolean | undefined>;

/**
 * One field error. `type` is the failing rule (`"required"`, `"server"`, a
 * schema code) and `message` its message; with `criteriaMode: 'all'` they
 * describe the first failure and `types` lists all of them.
 */
export interface FieldError {
  type: string;
  message?: string;
  types?: MultipleFieldErrors;
}

/**
 * Errors keyed by the full dotted field path. Divergence from react-hook-form,
 * which nests them (`errors.address.city`): here it is
 * `errors["address.city"]`. Read one field with `getFieldState(name).error`.
 */
export type FieldErrors<TValues extends FieldValues = FieldValues> = Partial<
  Record<FieldPath<TValues>, FieldError>
>;

/** When a field is validated. Same values as react-hook-form. */
export type ValidationMode = 'onSubmit' | 'onBlur' | 'onChange' | 'onTouched' | 'all';

/** Result of a `Resolver`: the parsed values, or the errors by path. */
export interface ResolverResult<TValues extends FieldValues = FieldValues> {
  values: TValues | Record<string, never>;
  errors: FieldErrors<TValues>;
}

/** Options passed to a `Resolver` on every run. */
export interface ResolverOptions {
  criteriaMode?: 'firstError' | 'all';
  names?: string[];
}

/** Schema adapter: validates all values at once (see `zodResolver`). */
export type Resolver<TValues extends FieldValues = FieldValues> = (
  values: TValues,
  context: unknown,
  options: ResolverOptions
) => Promise<ResolverResult<TValues>> | ResolverResult<TValues>;

/** Field-level rules for `Controller`/`FormField` when no resolver covers the field. */
export interface FieldRules {
  required?: boolean | string;
  min?: number | { value: number; message: string };
  max?: number | { value: number; message: string };
  minLength?: number | { value: number; message: string };
  maxLength?: number | { value: number; message: string };
  pattern?: RegExp | { value: RegExp; message: string };
  validate?: (value: unknown, values: FieldValues) => boolean | string | undefined | Promise<boolean | string | undefined>;
}

/** Form-wide state, re-read on every change. */
export interface FormState<TValues extends FieldValues = FieldValues> {
  errors: FieldErrors<TValues>;
  isDirty: boolean;
  dirtyFields: Partial<Record<string, boolean>>;
  touchedFields: Partial<Record<string, boolean>>;
  isSubmitting: boolean;
  isSubmitted: boolean;
  isSubmitSuccessful: boolean;
  submitCount: number;
  isValid: boolean;
  isValidating: boolean;
}

/** State of one field, as returned by `getFieldState`. */
export interface FieldState {
  invalid: boolean;
  isDirty: boolean;
  isTouched: boolean;
  error?: FieldError;
}

/** Options of `useForm`. Subset of react-hook-form's `UseFormProps`. */
export interface UseFormProps<TValues extends FieldValues = FieldValues> {
  defaultValues?: Partial<TValues>;
  values?: TValues;
  resolver?: Resolver<TValues>;
  mode?: ValidationMode;
  reValidateMode?: 'onChange' | 'onBlur' | 'onSubmit';
  criteriaMode?: 'firstError' | 'all';
  context?: unknown;
}

/** Options of `setValue`. */
export interface SetValueOptions {
  shouldValidate?: boolean;
  shouldDirty?: boolean;
  shouldTouch?: boolean;
}

/** Handler passed to `handleSubmit`. */
export type SubmitHandler<TValues extends FieldValues = FieldValues> = (
  values: TValues
) => unknown | Promise<unknown>;

/** Handler called by `handleSubmit` when validation fails. */
export type SubmitErrorHandler<TValues extends FieldValues = FieldValues> = (
  errors: FieldErrors<TValues>
) => unknown | Promise<unknown>;

/** Something with a `focus()` method, such as a `TextInput` ref. */
export interface Focusable {
  focus?: () => void;
}
