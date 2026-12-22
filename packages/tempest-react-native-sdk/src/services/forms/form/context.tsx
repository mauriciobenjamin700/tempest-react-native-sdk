import { createContext, useContext, type ReactNode } from 'react';

import type { FieldValues } from './types';
import type { UseFormReturn } from './useForm';

const FormContext = createContext<UseFormReturn<FieldValues> | null>(null);

/** Props of `FormProvider`: the `useForm` return spread, plus children. */
export type FormProviderProps<TValues extends FieldValues = FieldValues> = UseFormReturn<TValues> & {
  children?: ReactNode;
};

/**
 * Makes a form available to `useFormContext`, `FormField` and `Controller`
 * below it. Same usage as react-hook-form: `<FormProvider {...form}>`.
 *
 * @param props - The `useForm` return and the children.
 * @returns The provider.
 */
export function FormProvider<TValues extends FieldValues = FieldValues>({
  children,
  ...form
}: FormProviderProps<TValues>) {
  return (
    <FormContext.Provider value={form as unknown as UseFormReturn<FieldValues>}>{children}</FormContext.Provider>
  );
}

/**
 * Reads the form published by the nearest `FormProvider`. Returns `null`
 * outside a provider, like react-hook-form at runtime; unlike its type, the
 * return type says so, so the caller has to handle the missing provider.
 *
 * @example
 * const form = useFormContext<LoginValues>();
 * if (!form) throw new Error('LoginFields must be inside <FormProvider>');
 *
 * @returns The form API, or `null` outside a `FormProvider`.
 */
export function useFormContext<TValues extends FieldValues = FieldValues>(): UseFormReturn<TValues> | null {
  return useContext(FormContext) as unknown as UseFormReturn<TValues> | null;
}
