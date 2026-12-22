import { authEmail, createAuthSchemas, loginSchema, resetPasswordSchema, signUpSchema } from '../authSchemas';
import { createAuthFields, LOGIN_FIELDS } from '../authDefaults';
import { builtInAuthText } from '../authMessages';

describe('auth schemas', () => {
  test('authEmail trims and lower-cases before validating', () => {
    expect(authEmail().safeParse('  Ana@X.com ')).toEqual({ success: true, data: 'ana@x.com' });
    const empty = authEmail().safeParse('');
    expect(!empty.success && empty.error.issues[0].message).toBe('Informe seu e-mail');
    const bad = authEmail().safeParse('ana@');
    expect(!bad.success && bad.error.issues[0].message).toBe('Informe um e-mail válido');
  });

  test('object schemas report one issue per failing field with its path', () => {
    const result = loginSchema.safeParse({ email: 'x', password: '123' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path[0])).toEqual(['email', 'password']);
    }
    expect(signUpSchema.safeParse({ name: ' Ana Lu ', email: 'a@b.co', password: '12345678' })).toEqual({
      success: true,
      data: { name: 'Ana Lu', email: 'a@b.co', password: '12345678' },
    });
  });

  test('reset password reports the mismatch on confirmPassword, in the chosen language', () => {
    const pt = resetPasswordSchema.safeParse({ password: '12345678', confirmPassword: '12345679' });
    expect(!pt.success && pt.error.issues[0]).toEqual({ path: ['confirmPassword'], message: 'As senhas não coincidem' });
    const en = createAuthSchemas(builtInAuthText('en')).resetPassword.safeParse({ password: '12345678', confirmPassword: 'x' });
    expect(!en.success && en.error.issues[0].message).toBe("The passwords don't match");
  });
});

describe('auth schemas and fields by locale', () => {
  test('createAuthSchemas takes a locale tag and keeps pt-BR by default', () => {
    const pt = createAuthSchemas().login.safeParse({ email: '', password: '12345678' });
    expect(!pt.success && pt.error.issues[0].message).toBe('Informe seu e-mail');
    const en = createAuthSchemas('en-US').login.safeParse({ email: '', password: '12345678' });
    expect(!en.success && en.error.issues[0].message).toBe('Enter your email');
  });

  test('createAuthFields builds English lists and the exported lists stay pt-BR', () => {
    expect(createAuthFields('en').login[1].label).toBe('Password');
    expect(createAuthFields().login[1].label).toBe('Senha');
    expect(LOGIN_FIELDS[1].label).toBe('Senha');
  });
});
