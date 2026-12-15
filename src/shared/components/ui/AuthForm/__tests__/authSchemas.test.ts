import { authEmail, createAuthSchemas, loginSchema, resetPasswordSchema, signUpSchema } from '../authSchemas';
import { AUTH_MESSAGES } from '../authMessages';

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
    const en = createAuthSchemas(AUTH_MESSAGES.en).resetPassword.safeParse({ password: '12345678', confirmPassword: 'x' });
    expect(!en.success && en.error.issues[0].message).toBe("The passwords don't match");
  });
});
