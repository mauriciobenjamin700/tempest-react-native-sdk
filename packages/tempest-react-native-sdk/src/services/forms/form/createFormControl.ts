import { getPath, isEqualValue, setPath } from './paths';
import { runRules } from './rules';
import { initialSnapshot, omitPath, type FormSnapshot } from './state';
import type {
  FieldError,
  FieldErrors,
  FieldRules,
  FieldValues,
  Focusable,
  SetValueOptions,
  UseFormProps,
} from './types';

/** Registered field: its rules and the element to focus. */
interface FieldEntry {
  rules?: FieldRules;
  ref?: Focusable | null;
}

/**
 * The object behind `useForm`: a subscribable store holding values, errors and
 * flags. Exposed as `form.control` for `Controller`, `useWatch`,
 * `useFormState`, `useFieldArray` and `FormField`.
 */
export interface Control<TValues extends FieldValues = FieldValues> {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => FormSnapshot<TValues>;
  getOptions: () => UseFormProps<TValues>;
  setOptions: (options: UseFormProps<TValues>) => void;
  registerField: (name: string, rules?: FieldRules) => void;
  unregisterField: (name: string) => void;
  setFieldRef: (name: string, ref: Focusable | null) => void;
  focusField: (name: string) => void;
  setValue: (name: string, value: unknown, options?: SetValueOptions) => void;
  changeField: (name: string, value: unknown) => void;
  blurField: (name: string) => void;
  trigger: (name?: string | string[]) => Promise<boolean>;
  setError: (name: string, error: FieldError, options?: { shouldFocus?: boolean }) => void;
  clearErrors: (name?: string | string[]) => void;
  reset: (values?: Partial<TValues>, keep?: { keepErrors?: boolean; keepDirty?: boolean }) => void;
  resetField: (name: string) => void;
  submit: (
    onValid: (values: TValues) => unknown,
    onInvalid?: (errors: FieldErrors<TValues>) => unknown
  ) => Promise<void>;
}

/**
 * Creates the store a form runs on. Pure (no React), so it can be tested and
 * reused outside a component.
 *
 * `snapshot.isValid` is kept by a silent whole-form validation scheduled on
 * creation and after every value change, reset and field (un)registration;
 * it never records errors.
 *
 * @param options - The `useForm` options.
 * @returns The control.
 */
export function createFormControl<TValues extends FieldValues>(initialOptions: UseFormProps<TValues> = {}): Control<TValues> {
  let options = initialOptions;
  const fields = new Map<string, FieldEntry>();
  const listeners = new Set<() => void>();
  let snapshot = initialSnapshot((options.values ?? options.defaultValues ?? {}) as TValues);

  const update = (patch: Partial<FormSnapshot<TValues>>): void => {
    snapshot = { ...snapshot, ...patch };
    listeners.forEach((listener) => listener());
  };

  const entry = (name: string): FieldEntry => {
    const existing = fields.get(name);
    if (existing) return existing;
    const created: FieldEntry = {};
    fields.set(name, created);
    return created;
  };

  const validate = async (names?: string[]): Promise<{ errors: FieldErrors<TValues>; values: TValues }> => {
    const values = snapshot.values;
    if (options.resolver) {
      const result = await options.resolver(values, options.context, {
        criteriaMode: options.criteriaMode,
        names,
      });
      const ok = Object.keys(result.errors).length === 0;
      return { errors: result.errors, values: ok ? (result.values as TValues) : values };
    }
    const errors: Record<string, FieldError> = {};
    for (const [name, field] of fields) {
      if (!field.rules || (names && !names.includes(name))) continue;
      const error = await runRules(getPath(values, name), field.rules, values);
      if (error) errors[name] = error;
    }
    return { errors: errors as FieldErrors<TValues>, values };
  };

  let validitySeq = 0;
  let validityScheduled = false;

  /**
   * Validates the whole form without recording errors and stores the result
   * in `snapshot.isValid`. Calls made in the same tick are coalesced into one
   * run (scheduled on a resolved promise, which fake timers leave alone), and
   * a run superseded by a newer one is discarded.
   */
  const scheduleValidity = (): void => {
    if (validityScheduled) return;
    validityScheduled = true;
    void Promise.resolve().then(async () => {
      validityScheduled = false;
      const seq = ++validitySeq;
      const { errors } = await validate();
      if (seq !== validitySeq) return;
      const isValid = Object.keys(errors).length === 0;
      if (isValid !== snapshot.isValid) update({ isValid });
    });
  };

  const trigger = async (name?: string | string[]): Promise<boolean> => {
    const names = name === undefined ? undefined : Array.isArray(name) ? name : [name];
    update({ isValidating: true });
    const { errors: found } = await validate(names);
    let errors: Partial<Record<string, FieldError>> = names ? { ...snapshot.errors } : {};
    if (names) {
      for (const target of names) {
        errors = omitPath(errors, target);
        for (const [key, value] of Object.entries(found)) {
          if (key === target || key.startsWith(`${target}.`)) errors[key] = value as FieldError;
        }
      }
    } else {
      errors = { ...found } as Partial<Record<string, FieldError>>;
    }
    update({ errors: errors as FieldErrors<TValues>, isValidating: false });
    const relevant = names ? Object.keys(errors).filter((key) => names.some((n) => key === n || key.startsWith(`${n}.`))) : Object.keys(errors);
    return relevant.length === 0;
  };

  const shouldValidateOn = (event: 'change' | 'blur', name: string): boolean => {
    const mode = options.mode ?? 'onSubmit';
    if (snapshot.isSubmitted) {
      const re = options.reValidateMode ?? 'onChange';
      return (re === 'onChange' && event === 'change') || (re === 'onBlur' && event === 'blur');
    }
    if (mode === 'all') return true;
    if (mode === 'onChange') return event === 'change';
    if (mode === 'onBlur') return event === 'blur';
    if (mode === 'onTouched') return event === 'blur' || Boolean(snapshot.touchedFields[name]);
    return false;
  };

  const setValue = (name: string, value: unknown, setOptions: SetValueOptions = {}): void => {
    const values = setPath(snapshot.values, name, value);
    const patch: Partial<FormSnapshot<TValues>> = { values };
    if (setOptions.shouldDirty) {
      patch.dirtyFields = { ...snapshot.dirtyFields, [name]: !isEqualValue(value, getPath(snapshot.defaultValues, name)) };
    }
    if (setOptions.shouldTouch) patch.touchedFields = { ...snapshot.touchedFields, [name]: true };
    update(patch);
    scheduleValidity();
    if (setOptions.shouldValidate) void trigger(name);
  };

  const focusField = (name: string): void => {
    fields.get(name)?.ref?.focus?.();
  };

  scheduleValidity();

  return {
    getOptions: () => options,
    setOptions: (next) => {
      options = next;
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
    registerField: (name, rules) => {
      const field = entry(name);
      const changed = Boolean(field.rules) !== Boolean(rules);
      field.rules = rules;
      if (changed) scheduleValidity();
    },
    unregisterField: (name) => {
      fields.delete(name);
      scheduleValidity();
    },
    setFieldRef: (name, ref) => {
      entry(name).ref = ref;
    },
    focusField,
    setValue,
    changeField: (name, value) => {
      if (isEqualValue(value, getPath(snapshot.values, name))) return;
      setValue(name, value, { shouldDirty: true });
      if (shouldValidateOn('change', name)) void trigger(name);
    },
    blurField: (name) => {
      const validateNow = shouldValidateOn('blur', name);
      if (!snapshot.touchedFields[name]) update({ touchedFields: { ...snapshot.touchedFields, [name]: true } });
      if (validateNow) void trigger(name);
    },
    trigger,
    setError: (name, error, errorOptions = {}) => {
      update({ errors: { ...snapshot.errors, [name]: error } });
      if (errorOptions.shouldFocus) focusField(name);
    },
    clearErrors: (name) => {
      if (name === undefined) {
        update({ errors: {} });
        return;
      }
      let errors: Partial<Record<string, FieldError>> = snapshot.errors;
      for (const target of Array.isArray(name) ? name : [name]) errors = omitPath(errors, target);
      update({ errors: errors as FieldErrors<TValues> });
    },
    reset: (values, keep = {}) => {
      const next = initialSnapshot((values ?? snapshot.defaultValues) as TValues);
      update({
        ...next,
        errors: keep.keepErrors ? snapshot.errors : {},
        dirtyFields: keep.keepDirty ? snapshot.dirtyFields : {},
      });
      scheduleValidity();
    },
    resetField: (name) => {
      update({
        values: setPath(snapshot.values, name, getPath(snapshot.defaultValues, name)),
        errors: omitPath(snapshot.errors, name) as FieldErrors<TValues>,
        dirtyFields: omitPath(snapshot.dirtyFields, name),
        touchedFields: omitPath(snapshot.touchedFields, name),
      });
      scheduleValidity();
    },
    submit: async (onValid, onInvalid) => {
      update({ isSubmitting: true });
      const { errors, values } = await validate();
      const ok = Object.keys(errors).length === 0;
      update({ errors, isSubmitted: true, submitCount: snapshot.submitCount + 1 });
      try {
        if (ok) {
          await onValid(values);
        } else {
          const first = Object.keys(errors)[0];
          if (first) focusField(first);
          await onInvalid?.(errors);
        }
        update({ isSubmitting: false, isSubmitSuccessful: ok });
      } catch (error) {
        update({ isSubmitting: false, isSubmitSuccessful: false });
        throw error;
      }
    },
  };
}
