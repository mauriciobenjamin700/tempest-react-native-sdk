import { act, fireEvent, render, renderHook } from '@testing-library/react-native';
import { Pressable, Text, TextInput } from 'react-native';

import { Controller } from '../form/Controller';
import { useForm } from '../form/useForm';
import { useMoneyMask } from '../moneyMask';
import { useZodForm, type ZodLikeSchema } from '../schema';

type Signup = { name: string; age: number };

const signupSchema: ZodLikeSchema<Signup> & { _input: { name: string; age: string } } = {
  _input: { name: '', age: '' },
  safeParse: (value) => {
    const raw = value as { name: string; age: string };
    const issues = [
      ...(raw.name ? [] : [{ path: ['name'], message: 'Nome obrigatório', code: 'too_small' }]),
      ...(/^\d+$/.test(raw.age) ? [] : [{ path: ['age'], message: 'Idade inválida', code: 'invalid_type' }]),
    ];
    return issues.length ? { success: false, error: { issues } } : { success: true, data: { name: raw.name, age: Number(raw.age) } };
  },
};

function SignupForm({ onSubmit }: { onSubmit: (values: unknown) => void }) {
  const form = useZodForm(signupSchema, { defaultValues: { name: '', age: '' } });
  return (
    <>
      {(['name', 'age'] as const).map((field) => {
        const binding = form.register(field);
        return <TextInput key={field} accessibilityLabel={field} value={String(binding.value)} onChangeText={binding.onChangeText} />;
      })}
      <Text>{`errors:${form.formState.errors.name?.message ?? ''}|${form.formState.errors.age?.message ?? ''}`}</Text>
      <Pressable onPress={form.handleSubmit(onSubmit)}>
        <Text>save</Text>
      </Pressable>
    </>
  );
}

function AgreeForm({ onSubmit }: { onSubmit: (values: unknown) => void }) {
  const form = useForm<{ agree?: boolean; nickname: string }>({ defaultValues: { nickname: '' } });
  return (
    <>
      <Controller
        name="agree"
        control={form.control}
        defaultValue={false}
        rules={{ validate: (value) => value === true || 'Aceite os termos' }}
        render={({ field, fieldState }) => (
          <Pressable accessibilityRole="checkbox" onPress={() => field.onChange(!field.value)} onBlur={field.onBlur}>
            <Text>{`agree:${String(field.value)}|${fieldState.error?.message ?? 'ok'}`}</Text>
          </Pressable>
        )}
      />
      <Controller
        name="nickname"
        control={form.control}
        render={({ field }) => <TextInput accessibilityLabel="nickname" value={String(field.value)} onChange={field.onChange} />}
      />
      <Pressable onPress={form.handleSubmit(onSubmit)}>
        <Text>send</Text>
      </Pressable>
    </>
  );
}

describe('Controller', () => {
  test('binds a controlled component, validates rules and submits', async () => {
    const onSubmit = jest.fn();
    const screen = await render(<AgreeForm onSubmit={onSubmit} />);
    expect(screen.getByText('agree:false|ok')).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByText('send')));
    expect(screen.getByText('agree:false|Aceite os termos')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
    await act(async () => fireEvent.press(screen.getByRole('checkbox')));
    await act(async () => fireEvent(screen.getByLabelText('nickname'), 'change', { nativeEvent: { text: 'mau' } }));
    await act(async () => fireEvent.press(screen.getByText('send')));
    expect(onSubmit.mock.calls[0][0]).toEqual({ agree: true, nickname: 'mau' });
  });
});

describe('useZodForm', () => {
  test('maps schema issues to field errors and submits the parsed output', async () => {
    const onSubmit = jest.fn();
    const screen = await render(<SignupForm onSubmit={onSubmit} />);
    await act(async () => fireEvent.press(screen.getByText('save')));
    expect(screen.getByText('errors:Nome obrigatório|Idade inválida')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
    await act(async () => fireEvent.changeText(screen.getByLabelText('name'), 'Ana'));
    await act(async () => fireEvent.changeText(screen.getByLabelText('age'), '30'));
    await act(async () => fireEvent.press(screen.getByText('save')));
    expect(onSubmit.mock.calls[0][0]).toEqual({ name: 'Ana', age: 30 });
  });
});

describe('useMoneyMask', () => {
  test('formats cents, pins the caret and reports digits as cents', async () => {
    const onChange = jest.fn();
    const { result } = await renderHook(() => useMoneyMask({ value: 1234, onChange, maxCents: 99_999 }));
    expect(result.current.value.replace(/\s/g, ' ')).toBe('R$ 12,34');
    expect(result.current.selection).toEqual({ start: result.current.value.length, end: result.current.value.length });
    result.current.onChangeText('R$ 12,345');
    expect(onChange).toHaveBeenLastCalledWith(12345);
    result.current.onChangeText('R$ 1.234,567');
    expect(onChange).toHaveBeenLastCalledWith(12345);
    result.current.onChangeText('R$ ');
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  test('renders an empty field for a null amount', async () => {
    const { result } = await renderHook(() => useMoneyMask({ value: null, onChange: jest.fn() }));
    expect(result.current.value).toBe('');
    expect(result.current.keyboardType).toBe('number-pad');
  });
});
