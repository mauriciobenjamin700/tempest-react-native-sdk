import { useMemo } from 'react';

import { AUTH_MESSAGES } from '../../../../services/i18n/messages/auth';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { type AuthText, authTextFrom, builtInAuthText } from './authMessages';
import { createAuthSchemas, type AuthSchemas } from './authSchemas';
import type { AuthField, AuthFormLabels } from './types';

/** The default field lists of the four presets. */
export interface AuthFieldLists {
  login: readonly AuthField<'email' | 'password'>[];
  signUp: readonly AuthField<'name' | 'email' | 'password'>[];
  forgotPassword: readonly AuthField<'email'>[];
  resetPassword: readonly AuthField<'password' | 'confirmPassword'>[];
}

function fieldsFrom(t: AuthText): AuthFieldLists {
  const email = { name: 'email', type: 'email', label: t.email, placeholder: t.emailPlaceholder } as const;
  const newPassword = { type: 'password', autoComplete: 'new-password' } as const;
  return {
    login: [email, { name: 'password', type: 'password', label: t.password }],
    signUp: [
      { name: 'name', label: t.name, autoComplete: 'name' },
      email,
      { name: 'password', label: t.password, showStrength: true, ...newPassword },
    ],
    forgotPassword: [{ ...email, helperText: t.forgotHelper }],
    resetPassword: [
      { name: 'password', label: t.newPassword, showStrength: true, ...newPassword },
      { name: 'confirmPassword', label: t.confirmPassword, ...newPassword },
    ],
  };
}

/**
 * The default fields of the four presets in one language, from the SDK's
 * built-in sentences (English for `en`/`en-*`, pt-BR otherwise); the app's
 * `I18nProvider` catalog is not read. Spread one list to extend it.
 *
 * Native addition: the web SDK only exports the pt-BR lists.
 *
 * @example
 * <SignUpForm fields={[...createAuthFields('en').signUp, termsField]} schema={schema} onSubmit={signUp} />
 *
 * @param locale - Any BCP 47 tag. Default `'pt-BR'`.
 * @returns The field lists of `LoginForm`, `SignUpForm`, `ForgotPasswordForm` and `ResetPasswordForm`.
 */
export function createAuthFields(locale?: TempestLocale): AuthFieldLists {
  return fieldsFrom(builtInAuthText(locale));
}

/**
 * Sentences, preset fields and preset schemas of the auth components, read
 * from the `tempest.auth.*` catalog keys (see `useTempestText`).
 *
 * @param locale - The component's raw `locale` prop.
 * @returns The resolved sentences, fields and schemas.
 */
export function useAuthDefaults(locale?: TempestLocale): {
  t: AuthText;
  fields: AuthFieldLists;
  schemas: AuthSchemas;
} {
  const text = useTempestText(AUTH_MESSAGES, locale);
  return useMemo(() => {
    const t = authTextFrom(text.t);
    return { t, fields: fieldsFrom(t), schemas: createAuthSchemas(t) };
  }, [text]);
}

const PT_BR = builtInAuthText('pt-BR');
const PT_BR_FIELDS = fieldsFrom(PT_BR);

/** PT-BR defaults of {@link AuthFormLabels}. */
export const DEFAULT_AUTH_FORM_LABELS: AuthFormLabels = {
  divider: PT_BR.divider,
  error: PT_BR.error,
};

/** Default fields of `LoginForm` (pt-BR); spread to extend them. English: `createAuthFields('en').login`. */
export const LOGIN_FIELDS = PT_BR_FIELDS.login;
/** Default fields of `SignUpForm`: name, e-mail, password with strength meter (pt-BR). English: `createAuthFields('en').signUp`. */
export const SIGN_UP_FIELDS = PT_BR_FIELDS.signUp;
/** Default fields of `ForgotPasswordForm`: the e-mail with a helper line (pt-BR). English: `createAuthFields('en').forgotPassword`. */
export const FORGOT_PASSWORD_FIELDS = PT_BR_FIELDS.forgotPassword;
/** Default fields of `ResetPasswordForm`: new password and confirmation (pt-BR). English: `createAuthFields('en').resetPassword`. */
export const RESET_PASSWORD_FIELDS = PT_BR_FIELDS.resetPassword;
