import { act, fireEvent, render, renderHook } from '@testing-library/react-native';
import { Text } from 'react-native';

import { useAuthFormState } from '../useAuthFormState';
import { AuthForm } from '../AuthForm';
import { ForgotPasswordForm, LoginForm, ResetPasswordForm, SignUpForm } from '../presets';
import { type AuthSchema } from '../authSchemas';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (href: string) => mockPush(href) } }));

async function press(node: Parameters<typeof fireEvent.press>[0]) {
  await act(async () => {
    fireEvent.press(node);
  });
}

describe('LoginForm', () => {
  test('shows validation errors and does not submit invalid values', async () => {
    const onSubmit = jest.fn();
    const { getByText } = await render(<LoginForm onSubmit={onSubmit} />);
    await press(getByText('Entrar'));
    expect(getByText('Informe seu e-mail')).toBeTruthy();
    expect(getByText('A senha deve ter no mínimo 8 caracteres')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('submits normalized values and maps server field errors', async () => {
    const onSubmit = jest.fn().mockRejectedValue(Object.assign(new Error('422'), { fields: { email: 'E-mail já usado', tenant: 'Inativo' } }));
    const onError = jest.fn();
    const { getByLabelText, getByText } = await render(<LoginForm onSubmit={onSubmit} onError={onError} />);
    await fireEvent.changeText(getByLabelText('E-mail'), ' Ana@X.com ');
    await fireEvent.changeText(getByLabelText('Senha'), 'segredo123');
    await press(getByText('Entrar'));
    expect(onSubmit).toHaveBeenCalledWith({ email: 'ana@x.com', password: 'segredo123' });
    expect(getByText('E-mail já usado')).toBeTruthy();
    expect(getByText('Inativo')).toBeTruthy();
    expect(onError).toHaveBeenCalledTimes(1);
  });

  test('shows the fallback alert for an unknown error and nothing for an abort', async () => {
    const onSubmit = jest
      .fn()
      .mockRejectedValueOnce(new Error('boom'))
      .mockRejectedValueOnce(Object.assign(new Error('x'), { name: 'AbortError' }));
    const { getByLabelText, getByText, queryByText } = await render(
      <LoginForm onSubmit={onSubmit} defaultValues={{ email: 'a@b.co', password: '12345678' }} />
    );
    expect(getByLabelText('E-mail').props.value).toBe('a@b.co');
    await press(getByText('Entrar'));
    expect(getByText('Não foi possível concluir agora. Tente de novo.')).toBeTruthy();
    await press(getByText('Entrar'));
    expect(queryByText('Não foi possível concluir agora. Tente de novo.')).toBeNull();
  });

  test.each(['SessionSupersededError', 'ResumableUploadSupersededError'])(
    'shows nothing for a %s, like the web SDK',
    async (name) => {
      const onError = jest.fn();
      const onSubmit = jest.fn().mockRejectedValueOnce(Object.assign(new Error('superseded'), { name }));
      const { getByText, queryByText } = await render(
        <LoginForm onSubmit={onSubmit} onError={onError} defaultValues={{ email: 'a@b.co', password: '12345678' }} />
      );
      await press(getByText('Entrar'));
      expect(queryByText('Não foi possível concluir agora. Tente de novo.')).toBeNull();
      expect(onError).toHaveBeenCalledTimes(1);
    }
  );

  test('renders links only for safe routes and navigates with Expo Router', async () => {
    const { getByText, queryByText } = await render(
      <LoginForm onSubmit={jest.fn()} links={{ forgotPassword: '/recuperar', signUp: 'javascript:alert(1)' }} locale="en" />
    );
    expect(queryByText('Sign up')).toBeNull();
    await press(getByText('Forgot your password?'));
    expect(mockPush).toHaveBeenCalledWith('/recuperar');
  });
});

describe('other presets', () => {
  test('sign-up, forgot and reset render their defaults', async () => {
    const { getByText } = await render(<SignUpForm onSubmit={jest.fn()} links={{ signIn: '/login' }} />);
    expect(getByText('Criar conta')).toBeTruthy();
    expect(getByText('Já tem uma conta?')).toBeTruthy();
    const forgot = await render(<ForgotPasswordForm onSubmit={jest.fn()} />);
    expect(forgot.getByText('Enviaremos um link para você criar uma nova senha.')).toBeTruthy();
    const onSubmit = jest.fn();
    const reset = await render(<ResetPasswordForm onSubmit={onSubmit} hints={['Pelo menos 8 caracteres']} />);
    expect(reset.getByLabelText('Requisitos da senha')).toBeTruthy();
    await fireEvent.changeText(reset.getByLabelText('Nova senha'), '12345678');
    await fireEvent.changeText(reset.getByLabelText('Confirme a nova senha'), '1234567x');
    await press(reset.getByText('Redefinir senha'));
    expect(reset.getByText('As senhas não coincidem')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('AuthForm', () => {
  test('accepts any safeParse schema, checkbox fields, render fields and social slot', async () => {
    const schema: AuthSchema<{ terms: boolean; code: string }> = {
      safeParse: (input) => {
        const values = input as { terms: boolean; code: string };
        return values.terms
          ? { success: true, data: values }
          : { success: false, error: { issues: [{ path: ['terms'], message: 'Aceite os termos' }] } };
      },
    };
    const onSubmit = jest.fn();
    const { getByText, getByRole } = await render(
      <AuthForm
        schema={schema}
        fields={[
          { name: 'terms', type: 'checkbox', label: 'Aceito os termos' },
          { name: 'code', label: 'Código', render: ({ field }) => <Text onPress={() => field.onChange('42')}>{`code:${String(field.value)}`}</Text> },
        ]}
        onSubmit={onSubmit}
        social={<Text>Google</Text>}
      />
    );
    expect(getByText('ou')).toBeTruthy();
    await press(getByText('Enviar'));
    expect(getByText('Aceite os termos')).toBeTruthy();
    await fireEvent.press(getByText('code:'));
    await fireEvent.press(getByRole('checkbox'));
    await press(getByText('Enviar'));
    expect(onSubmit).toHaveBeenCalledWith({ terms: true, code: '42' });
  });

  test('wraps string slots in Text so they render on native', async () => {
    const schema: AuthSchema<{ code: string }> = { safeParse: (input) => ({ success: true, data: input as { code: string } }) };
    const { getByText } = await render(
      <AuthForm schema={schema} fields={[{ name: 'code', label: 'Código' }]} onSubmit={jest.fn()} beforeSubmit="Antes" afterSubmit="Depois" social="Google" />
    );
    expect(getByText('Antes').type).toBe('Text');
    expect(getByText('Depois').type).toBe('Text');
    expect(getByText('Google').type).toBe('Text');
  });
});

describe('useAuthFormState', () => {
  test('keeps every change made in the same tick', async () => {
    const onSubmit = jest.fn();
    const schema: AuthSchema<unknown> = { safeParse: (input) => ({ success: true, data: input }) };
    const { result } = await renderHook(() =>
      useAuthFormState({
        schema,
        fields: [{ name: 'email', label: 'E-mail' }, { name: 'password', label: 'Senha' }],
        onSubmit,
        fallbackError: 'erro',
      })
    );
    await act(async () => {
      result.current.setValue('email', 'a@b.co');
      result.current.setValue('password', 'segredo');
    });
    expect(result.current.values).toEqual({ email: 'a@b.co', password: 'segredo' });
    await act(async () => {
      await result.current.submit();
    });
    expect(onSubmit).toHaveBeenCalledWith({ email: 'a@b.co', password: 'segredo' });
  });
});
