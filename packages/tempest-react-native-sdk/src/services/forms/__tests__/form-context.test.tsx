import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { FormProvider, useFormContext } from '../form/context';
import { useForm, type UseFormReturn } from '../form/useForm';

type Values = { email: string };

describe('useFormContext', () => {
  test('is typed and returns null outside a FormProvider', async () => {
    const { result } = await renderHook(() => useFormContext<Values>());
    const form: UseFormReturn<Values> | null = result.current;
    expect(form).toBeNull();
    const nullable: null extends ReturnType<typeof useFormContext<Values>> ? true : false = true;
    expect(nullable).toBe(true);
  });

  test('returns the form inside a FormProvider', async () => {
    function Wrapper({ children }: { children: ReactNode }) {
      const form = useForm<Values>({ defaultValues: { email: 'a@b.com' } });
      return <FormProvider {...form}>{children}</FormProvider>;
    }
    const { result } = await renderHook(() => useFormContext<Values>(), { wrapper: Wrapper });
    expect(result.current?.getValues('email')).toBe('a@b.com');
  });
});
