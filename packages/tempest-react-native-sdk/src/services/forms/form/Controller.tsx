import { useEffect, useSyncExternalStore, type ReactElement } from 'react';

import type { Control } from './createFormControl';
import { useResolvedControl } from './hooks';
import { getPath } from './paths';
import { toFormState } from './state';
import type { FieldPath, FieldRules, FieldState, FieldValues, Focusable, FormState } from './types';
import { readChangeValue, readFieldState } from './useForm';

/** The binding `Controller` hands to its `render`. */
export interface ControllerRenderProps {
  name: string;
  value: unknown;
  onChange: (valueOrEvent: unknown) => void;
  onBlur: () => void;
  ref: (instance: Focusable | null) => void;
}

/** Options of `useController` / props of `Controller`. */
export interface UseControllerProps<TValues extends FieldValues = FieldValues> {
  name: FieldPath<TValues>;
  control?: Control<TValues>;
  rules?: FieldRules;
  defaultValue?: unknown;
}

/** What `useController` returns. */
export interface UseControllerReturn<TValues extends FieldValues = FieldValues> {
  field: ControllerRenderProps;
  fieldState: FieldState;
  formState: FormState<TValues>;
}

/**
 * Binds one field to a controlled component (`value` + `onChange`). Same
 * shape as react-hook-form's `useController`; `onChange` accepts the raw value
 * or a change event.
 *
 * @param props - Field name, control, rules and default value.
 * @returns `field`, `fieldState` and `formState`.
 */
export function useController<TValues extends FieldValues = FieldValues>(
  props: UseControllerProps<TValues>
): UseControllerReturn<TValues> {
  const { name, rules, defaultValue } = props;
  const control = useResolvedControl(props.control);
  const snapshot = useSyncExternalStore(control.subscribe, control.getSnapshot, control.getSnapshot);

  useEffect(() => {
    control.registerField(name, rules);
  }, [control, name, rules]);

  useEffect(() => {
    if (defaultValue !== undefined && getPath(control.getSnapshot().values, name) === undefined) {
      control.setValue(name, defaultValue);
    }
  }, [control, name, defaultValue]);

  const value = getPath(snapshot.values, name);
  return {
    field: {
      name,
      value: value === undefined ? defaultValue : value,
      onChange: (input) => control.changeField(name, readChangeValue(input)),
      onBlur: () => control.blurField(name),
      ref: (instance) => control.setFieldRef(name, instance),
    },
    fieldState: readFieldState(control as unknown as Control<FieldValues>, name),
    formState: toFormState(snapshot),
  };
}

/** Props of `Controller`. */
export interface ControllerProps<TValues extends FieldValues = FieldValues> extends UseControllerProps<TValues> {
  render: (props: UseControllerReturn<TValues>) => ReactElement;
}

/**
 * Component form of `useController`.
 *
 * @example
 * <Controller name="agree" control={form.control} render={({ field }) => (
 *   <Switch label="Aceito os termos" checked={Boolean(field.value)} onChange={field.onChange} />
 * )} />
 *
 * @param props - `useController` options and `render`.
 * @returns What `render` returns.
 */
export function Controller<TValues extends FieldValues = FieldValues>({ render, ...props }: ControllerProps<TValues>) {
  return render(useController(props));
}
