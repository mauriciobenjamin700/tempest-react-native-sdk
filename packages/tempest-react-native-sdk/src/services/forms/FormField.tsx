import { cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';

import { Controller } from './form/Controller';
import type { Control } from './form/createFormControl';
import type { FieldPath, FieldRules, FieldValues, Focusable } from './form/types';

/**
 * Props `FormField` injects into its child. Besides the web contract
 * (`value`, `onChange`, `onBlur`, `ref`, `error`, `label`, `helperText`,
 * `required`), it adds `onChangeText` and `hint` so the SDK `Input` (and any
 * `TextInput`) binds without an adapter. A `TextInput` fires both `onChange`
 * and `onChangeText` per keystroke; both carry the same text and the form
 * ignores a change to the value it already holds, so the field changes (and
 * validates) once.
 */
export interface FormFieldChildProps {
  name: string;
  value: unknown;
  onChange: (valueOrEvent: unknown) => void;
  onChangeText: (text: string) => void;
  onBlur: () => void;
  ref: (instance: Focusable | null) => void;
  error?: string;
  'aria-invalid'?: boolean;
  label?: ReactNode;
  helperText?: ReactNode;
  hint?: ReactNode;
  required?: boolean;
}

/** Props of `FormField`. */
export interface FormFieldProps<TValues extends FieldValues = FieldValues> {
  /** Field name (dot path supported). */
  name: FieldPath<TValues>;
  label?: ReactNode;
  /** Shown when there is no error; also passed as `hint`. */
  helperText?: ReactNode;
  required?: boolean;
  /** Field rules, used when no resolver covers the field. */
  rules?: FieldRules;
  /** Explicit control; optional inside a `FormProvider`. */
  control?: Control<TValues>;
  /** The control to render; receives `FormFieldChildProps` via `cloneElement`. */
  children: ReactElement;
}

/**
 * Glue between the form and any controlled SDK control: routes value, change,
 * blur and the error message into the child, removing the per-field
 * `Controller` boilerplate.
 *
 * @example
 * <FormProvider {...form}>
 *   <FormField name="email" label="Email" required><Input /></FormField>
 * </FormProvider>
 */
export function FormField<TValues extends FieldValues = FieldValues>({
  name,
  label,
  helperText,
  required,
  rules,
  control,
  children,
}: FormFieldProps<TValues>) {
  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      render={({ field, fieldState }) => {
        if (!isValidElement(children)) return children;
        const error = fieldState.error?.message;
        const help = error ? undefined : helperText;
        return cloneElement(children as ReactElement<FormFieldChildProps>, {
          name: field.name,
          value: field.value,
          onChange: field.onChange,
          onChangeText: field.onChange,
          onBlur: field.onBlur,
          ref: field.ref,
          label,
          helperText: help,
          hint: help,
          error,
          required,
          'aria-invalid': Boolean(error),
        });
      }}
    />
  );
}
