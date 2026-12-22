import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Input } from '../../../shared/components/ui/Input';

import { createFormControl } from '../form/createFormControl';
import { FormProvider } from '../form/context';
import { useForm } from '../form/useForm';
import { FormField } from '../FormField';
import { zodResolver, type ZodLikeSchema } from '../schema';

const nameSchema: ZodLikeSchema<{ name: string }> = {
  safeParse: (value) => {
    const name = String((value as { name?: unknown }).name ?? '');
    return name.length > 0
      ? { success: true, data: { name } }
      : { success: false, error: { issues: [{ path: ['name'], message: 'Obrigatório', code: 'too_small' }] } };
  },
};

function RulesForm() {
  const form = useForm({ defaultValues: { name: '' } });
  return (
    <FormProvider {...form}>
      <FormField name="name" rules={{ required: 'Obrigatório' }}>
        <Input accessibilityLabel="name" />
      </FormField>
      <Text>{form.formState.isValid ? 'valid' : 'invalid'}</Text>
      <Text>{form.formState.errors.name ? 'error shown' : 'no error shown'}</Text>
    </FormProvider>
  );
}

function PlainForm() {
  const form = useForm({ defaultValues: { note: '' } });
  return <Text>{form.formState.isValid ? 'valid' : 'invalid'}</Text>;
}

describe('formState.isValid', () => {
  test('an empty required field is invalid from the first render, without showing the error', async () => {
    const screen = await render(<RulesForm />);
    expect(screen.getByText('invalid')).toBeTruthy();
    await waitFor(() => expect(screen.getByText('invalid')).toBeTruthy());
    expect(screen.getByText('no error shown')).toBeTruthy();
    await act(async () => fireEvent.changeText(screen.getByLabelText('name'), 'Ana'));
    await waitFor(() => expect(screen.getByText('valid')).toBeTruthy());
    await act(async () => fireEvent.changeText(screen.getByLabelText('name'), ''));
    await waitFor(() => expect(screen.getByText('invalid')).toBeTruthy());
    expect(screen.getByText('no error shown')).toBeTruthy();
  });

  test('a form with no rules and no resolver becomes valid', async () => {
    const screen = await render(<PlainForm />);
    await waitFor(() => expect(screen.getByText('valid')).toBeTruthy());
  });

  test('a resolver form starts invalid and follows the values', async () => {
    const control = createFormControl({ defaultValues: { name: '' }, resolver: zodResolver(nameSchema) });
    expect(control.getSnapshot().isValid).toBe(false);
    await act(async () => {
      await Promise.resolve();
    });
    expect(control.getSnapshot().isValid).toBe(false);
    expect(control.getSnapshot().errors).toEqual({});
    control.changeField('name', 'Ana');
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(control.getSnapshot().isValid).toBe(true);
  });
});
