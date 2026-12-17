import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { Input } from '../../../shared/components/ui/Input';
import { TempestApiError } from '../../http/errors';

import { applyApiFieldErrors } from '../applyApiFieldErrors';
import { FormProvider } from '../form/context';
import { useWatch } from '../form/hooks';
import { useFieldArray } from '../form/useFieldArray';
import { useForm, type UseFormReturn } from '../form/useForm';
import { FormField } from '../FormField';

type Values = { email: string; items: { title: string }[] };

function Watcher() {
  const email = useWatch({ name: 'email' });
  return <Text>watch:{String(email)}</Text>;
}

function Items() {
  const { fields, append, remove } = useFieldArray<{ title: string }>({ name: 'items' });
  return (
    <>
      {fields.map((field, index) => (
        <Pressable key={field.id} onPress={() => remove(index)}>
          <Text>{field.title}</Text>
        </Pressable>
      ))}
      <Pressable onPress={() => append({ title: `item ${fields.length + 1}` })}>
        <Text>add</Text>
      </Pressable>
    </>
  );
}

function Screen({ onSubmit, expose }: { onSubmit: (values: Values) => void; expose?: (form: UseFormReturn<Values>) => void }) {
  const form = useForm<Values>({ defaultValues: { email: '', items: [] } });
  expose?.(form);
  return (
    <FormProvider {...form}>
      <FormField name="email" label="Email" helperText="Seu e-mail" rules={{ required: 'Obrigatório' }}>
        <Input accessibilityLabel="email" />
      </FormField>
      <Watcher />
      <Items />
      <Text>{form.formState.isDirty ? 'dirty' : 'clean'}</Text>
      <Pressable onPress={form.handleSubmit(onSubmit)}>
        <Text>submit</Text>
      </Pressable>
    </FormProvider>
  );
}

describe('useForm + FormField', () => {
  test('shows the rule error on submit, then submits typed values', async () => {
    const onSubmit = jest.fn();
    const screen = await render(<Screen onSubmit={onSubmit} />);
    expect(screen.getByText('Seu e-mail')).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByText('submit')));
    expect(screen.getByText('Obrigatório')).toBeTruthy();
    expect(screen.queryByText('Seu e-mail')).toBeNull();
    expect(onSubmit).not.toHaveBeenCalled();
    await act(async () => fireEvent.changeText(screen.getByLabelText('email'), 'a@b.com'));
    await waitFor(() => expect(screen.queryByText('Obrigatório')).toBeNull());
    expect(screen.getByText('watch:a@b.com')).toBeTruthy();
    expect(screen.getByText('dirty')).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByText('submit')));
    expect(onSubmit).toHaveBeenCalledWith({ email: 'a@b.com', items: [] });
  });

  test('useFieldArray appends and removes items with stable keys', async () => {
    const screen = await render(<Screen onSubmit={jest.fn()} />);
    await act(async () => fireEvent.press(screen.getByText('add')));
    await act(async () => fireEvent.press(screen.getByText('add')));
    expect(screen.getByText('item 1')).toBeTruthy();
    expect(screen.getByText('item 2')).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByText('item 1')));
    expect(screen.queryByText('item 1')).toBeNull();
    expect(screen.getByText('item 2')).toBeTruthy();
  });

  test('applyApiFieldErrors marks known fields and returns the rest', async () => {
    let form: UseFormReturn<Values> | undefined;
    const screen = await render(<Screen onSubmit={jest.fn()} expose={(value) => (form = value)} />);
    const error = new TempestApiError({ status: 422, detail: 'x', fields: { email: 'Já usado', other: 'Fora' } });
    let result: ReturnType<typeof applyApiFieldErrors> | undefined;
    await act(async () => {
      result = applyApiFieldErrors(form!, error);
    });
    expect(result).toEqual({ marked: ['email'], unmatched: { other: 'Fora' } });
    expect(screen.getByText('Já usado')).toBeTruthy();
    expect(applyApiFieldErrors(form!, new Error('x'))).toEqual({ marked: [], unmatched: {} });
  });
});
