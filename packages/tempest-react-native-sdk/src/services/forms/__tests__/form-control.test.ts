import { createFormControl } from '../form/createFormControl';
import { validateForm, zodResolver, type ZodLikeSchema } from '../schema';

const emailSchema: ZodLikeSchema<{ email: string }> = {
  safeParse: (value) => {
    const email = String((value as { email?: unknown }).email ?? '');
    return email.includes('@')
      ? { success: true, data: { email: email.trim().toLowerCase() } }
      : {
          success: false,
          error: {
            issues: [
              { path: ['email'], message: 'E-mail inválido', code: 'invalid_string' },
              { path: ['email'], message: 'second', code: 'custom' },
            ],
          },
        };
  },
};

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe('createFormControl', () => {
  test('runs field rules on submit and hands the values to onValid', async () => {
    const control = createFormControl({ defaultValues: { name: '' } });
    control.registerField('name', { required: 'Obrigatório', minLength: { value: 3, message: 'Curto' } });
    const onValid = jest.fn();
    const onInvalid = jest.fn();
    await control.submit(onValid, onInvalid);
    expect(onInvalid).toHaveBeenCalledWith({ name: { type: 'required', message: 'Obrigatório' } });
    control.changeField('name', 'Jo');
    await flush();
    expect(control.getSnapshot().errors).toEqual({ name: { type: 'minLength', message: 'Curto' } });
    control.changeField('name', 'José');
    await flush();
    await control.submit(onValid);
    expect(onValid).toHaveBeenCalledWith({ name: 'José' });
    expect(control.getSnapshot().submitCount).toBe(2);
    expect(control.getSnapshot().isSubmitSuccessful).toBe(true);
  });

  test('tracks dirty and touched, and reset restores defaults', () => {
    const control = createFormControl({ defaultValues: { address: { city: 'Recife' } } });
    control.changeField('address.city', 'Natal');
    control.blurField('address.city');
    expect(control.getSnapshot().values).toEqual({ address: { city: 'Natal' } });
    expect(control.getSnapshot().dirtyFields['address.city']).toBe(true);
    expect(control.getSnapshot().touchedFields['address.city']).toBe(true);
    control.reset();
    expect(control.getSnapshot().values).toEqual({ address: { city: 'Recife' } });
    expect(control.getSnapshot().dirtyFields).toEqual({});
  });

  test('onBlur mode validates on blur only', async () => {
    const control = createFormControl({ mode: 'onBlur', defaultValues: { a: '' } });
    control.registerField('a', { required: true });
    control.changeField('a', 'x');
    control.changeField('a', '');
    await flush();
    expect(control.getSnapshot().errors).toEqual({});
    control.blurField('a');
    await flush();
    expect(control.getSnapshot().errors.a?.type).toBe('required');
  });

  test('uses the resolver output as submitted values', async () => {
    const control = createFormControl({ defaultValues: { email: ' A@B.COM ' }, resolver: zodResolver(emailSchema) });
    const onValid = jest.fn();
    await control.submit(onValid);
    expect(onValid).toHaveBeenCalledWith({ email: 'a@b.com' });
  });

  test('setError focuses the field and clearErrors removes nested keys', () => {
    const control = createFormControl({});
    const focus = jest.fn();
    control.setFieldRef('a', { focus });
    control.setError('a', { type: 'server', message: 'x' }, { shouldFocus: true });
    control.setError('b.c', { type: 'server' });
    expect(focus).toHaveBeenCalled();
    control.clearErrors('b');
    expect(Object.keys(control.getSnapshot().errors)).toEqual(['a']);
  });
});

describe('zodResolver / validateForm', () => {
  test('keeps the first issue per path unless criteriaMode is all', async () => {
    const resolver = zodResolver(emailSchema);
    const first = await resolver({ email: 'x' }, undefined, {});
    expect(first.errors).toEqual({ email: { type: 'invalid_string', message: 'E-mail inválido' } });
    const all = await resolver({ email: 'x' }, undefined, { criteriaMode: 'all' });
    expect(all.errors.email).toEqual({
      type: 'invalid_string',
      message: 'E-mail inválido',
      types: { invalid_string: 'E-mail inválido', custom: 'second' },
    });
  });

  test('criteriaMode all groups repeated codes of one path into an array', async () => {
    const schema: ZodLikeSchema<{ password: string }> = {
      safeParse: () => ({
        success: false,
        error: {
          issues: [
            { path: ['password'], message: 'Uma maiúscula', code: 'custom' },
            { path: ['password'], message: 'Um número', code: 'custom' },
            { path: ['password'], message: 'Curta', code: 'too_small' },
          ],
        },
      }),
    };
    const { errors } = await zodResolver(schema)({ password: 'a' }, undefined, { criteriaMode: 'all' });
    expect(errors.password).toEqual({
      type: 'custom',
      message: 'Uma maiúscula',
      types: { custom: ['Uma maiúscula', 'Um número'], too_small: 'Curta' },
    });
  });

  test('zodResolver files a schema-level issue under root, the key setError uses', async () => {
    const schema: ZodLikeSchema<{ a: string; b: string }> = {
      safeParse: () => ({ success: false, error: { issues: [{ path: [], message: 'Campos não conferem', code: 'custom' }] } }),
    };
    const control = createFormControl({ defaultValues: { a: '', b: '' }, resolver: zodResolver(schema) });
    await control.submit(jest.fn());
    expect(control.getSnapshot().errors).toEqual({ root: { type: 'custom', message: 'Campos não conferem' } });
    control.clearErrors('root');
    expect(control.getSnapshot().errors).toEqual({});
    expect(validateForm(schema, {}).errors).toEqual({ _root: 'Campos não conferem' });
  });

  test('validateForm returns a flat message map', () => {
    expect(validateForm(emailSchema, { email: 'x' })).toEqual({ success: false, errors: { email: 'E-mail inválido' } });
    expect(validateForm(emailSchema, { email: 'a@b' })).toEqual({ success: true, data: { email: 'a@b' }, errors: {} });
  });
});
