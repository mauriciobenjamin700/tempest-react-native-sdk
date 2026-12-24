import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { createFormControl, type Control } from './createFormControl';
import { getPath, isEqualValue } from './paths';
import { toFormState } from './state';
import type {
  FieldError,
  FieldPath,
  FieldRules,
  FieldState,
  FieldValues,
  Focusable,
  FormState,
  SetValueOptions,
  SubmitErrorHandler,
  SubmitHandler,
  UseFormProps,
} from './types';

/**
 * Props returned by `register`. Divergence from react-hook-form: React Native
 * has no uncontrolled DOM input to read from, so `register` returns a
 * controlled binding (`value` + `onChangeText`) for a `TextInput`/`Input`.
 * `onChange` also accepts a raw value or a change event.
 */
export interface UseFormRegisterReturn {
  name: string;
  value: unknown;
  onChangeText: (text: string) => void;
  onChange: (valueOrEvent: unknown) => void;
  onBlur: () => void;
  ref: (instance: Focusable | null) => void;
}

/** `register(name, rules)`. */
export type UseFormRegister<TValues extends FieldValues = FieldValues> = (
  name: FieldPath<TValues>,
  rules?: FieldRules
) => UseFormRegisterReturn;

/** What `useForm` returns. Same member names as react-hook-form. */
export interface UseFormReturn<TValues extends FieldValues = FieldValues> {
  control: Control<TValues>;
  formState: FormState<TValues>;
  register: UseFormRegister<TValues>;
  unregister: (name: FieldPath<TValues>) => void;
  handleSubmit: (
    onValid: SubmitHandler<TValues>,
    onInvalid?: SubmitErrorHandler<TValues>
  ) => (event?: { preventDefault?: () => void }) => Promise<void>;
  watch: (name?: FieldPath<TValues>) => unknown;
  getValues: {
    (): TValues;
    (name: FieldPath<TValues>): unknown;
  };
  setValue: (name: FieldPath<TValues>, value: unknown, options?: SetValueOptions) => void;
  setError: (name: FieldPath<TValues> | 'root', error: FieldError, options?: { shouldFocus?: boolean }) => void;
  clearErrors: (name?: FieldPath<TValues> | FieldPath<TValues>[]) => void;
  trigger: (name?: FieldPath<TValues> | FieldPath<TValues>[]) => Promise<boolean>;
  reset: (values?: Partial<TValues>, options?: { keepErrors?: boolean; keepDirty?: boolean }) => void;
  resetField: (name: FieldPath<TValues>) => void;
  setFocus: (name: FieldPath<TValues>) => void;
  getFieldState: (name: FieldPath<TValues>) => FieldState;
}

/**
 * Reads the value out of whatever a control hands to `onChange`: a change
 * event (`nativeEvent.text` or `target.value`) or the raw value.
 *
 * @param input - The `onChange` argument.
 * @returns The field value.
 */
export function readChangeValue(input: unknown): unknown {
  if (input && typeof input === 'object') {
    const event = input as { nativeEvent?: { text?: unknown }; target?: { value?: unknown } };
    if (event.nativeEvent && 'text' in event.nativeEvent) return event.nativeEvent.text;
    if (event.target && typeof event.target === 'object' && 'value' in event.target) return event.target.value;
  }
  return input;
}

/**
 * Builds the `getFieldState` result for one field from the control.
 *
 * @param control - The form control.
 * @param name - The field path.
 * @returns The field state.
 */
export function readFieldState(control: Control<FieldValues>, name: string): FieldState {
  const snapshot = control.getSnapshot();
  const error = (snapshot.errors as Record<string, FieldError | undefined>)[name];
  return {
    invalid: Boolean(error),
    isDirty: Boolean(snapshot.dirtyFields[name]),
    isTouched: Boolean(snapshot.touchedFields[name]),
    error,
  };
}

/**
 * Form state hook with the react-hook-form API (`register`, `handleSubmit`,
 * `formState`, `setValue`, `reset`, ...), implemented in the SDK because
 * react-hook-form is not a dependency of the native package.
 *
 * Divergences: errors are keyed by the full dotted path
 * (`errors["address.city"]`); `register` returns a controlled binding;
 * the hook re-renders on every form change (no proxy subscription);
 * `formState.isValid` reflects the last validation run.
 *
 * `values` follows react-hook-form: it seeds the form and, when a later
 * render passes deeply different data, resets the form to it. An inline
 * literal with the same content is ignored, so it neither loops nor wipes
 * user edits.
 *
 * @example
 * const form = useForm({ defaultValues: { email: '' } });
 * const email = form.register('email', { required: 'Obrigatório' });
 * <Input value={String(email.value ?? '')} onChangeText={email.onChangeText} onBlur={email.onBlur} />
 * <Button label="Salvar" onPress={form.handleSubmit(save)} />
 *
 * @param options - Defaults, resolver, validation mode.
 * @returns The form API.
 */
export function useForm<TValues extends FieldValues = FieldValues>(
  options: UseFormProps<TValues> = {}
): UseFormReturn<TValues> {
  const [control] = useState(() => createFormControl(options));
  useEffect(() => {
    control.setOptions(options);
  });
  const appliedValues = useRef(options.values);
  useEffect(() => {
    if (!options.values || isEqualValue(options.values, appliedValues.current)) return;
    appliedValues.current = options.values;
    control.reset(options.values);
  }, [control, options.values]);
  const snapshot = useSyncExternalStore(control.subscribe, control.getSnapshot, control.getSnapshot);
  const anyControl = control as unknown as Control<FieldValues>;

  return {
    control,
    formState: toFormState(snapshot),
    register: (name, rules) => {
      control.registerField(name, rules);
      return {
        name,
        value: getPath(snapshot.values, name),
        onChangeText: (text) => control.changeField(name, text),
        onChange: (input) => control.changeField(name, readChangeValue(input)),
        onBlur: () => control.blurField(name),
        ref: (instance) => control.setFieldRef(name, instance),
      };
    },
    unregister: (name) => control.unregisterField(name),
    handleSubmit: (onValid, onInvalid) => async (event) => {
      event?.preventDefault?.();
      await control.submit(onValid, onInvalid);
    },
    watch: (name) => (name === undefined ? control.getSnapshot().values : getPath(control.getSnapshot().values, name)),
    getValues: ((name?: string) =>
      name === undefined ? control.getSnapshot().values : getPath(control.getSnapshot().values, name)) as UseFormReturn<TValues>['getValues'],
    setValue: control.setValue,
    setError: control.setError,
    clearErrors: control.clearErrors,
    trigger: control.trigger,
    reset: control.reset,
    resetField: control.resetField,
    setFocus: control.focusField,
    getFieldState: (name) => readFieldState(anyControl, name),
  };
}
