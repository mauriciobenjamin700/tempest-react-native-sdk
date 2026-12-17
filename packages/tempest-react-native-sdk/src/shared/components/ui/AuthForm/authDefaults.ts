import { AUTH_MESSAGES, type AuthLocale } from './authMessages';
import { createAuthSchemas, type AuthSchemas } from './authSchemas';
import type { AuthField, AuthFormLabels } from './types';

type AuthText = (typeof AUTH_MESSAGES)[AuthLocale];

interface AuthFieldLists {
  login: readonly AuthField<'email' | 'password'>[];
  signUp: readonly AuthField<'name' | 'email' | 'password'>[];
  forgotPassword: readonly AuthField<'email'>[];
  resetPassword: readonly AuthField<'password' | 'confirmPassword'>[];
}

function authFields(t: AuthText): AuthFieldLists {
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

const DEFAULTS: Record<AuthLocale, { t: AuthText; fields: AuthFieldLists; schemas: AuthSchemas }> = {
  'pt-BR': { t: AUTH_MESSAGES['pt-BR'], fields: authFields(AUTH_MESSAGES['pt-BR']), schemas: createAuthSchemas(AUTH_MESSAGES['pt-BR']) },
  en: { t: AUTH_MESSAGES.en, fields: authFields(AUTH_MESSAGES.en), schemas: createAuthSchemas(AUTH_MESSAGES.en) },
};

/** Sentences, preset fields and preset schemas of one locale (built once). */
export function authDefaults(locale: AuthLocale = 'pt-BR') {
  return DEFAULTS[locale];
}

/** PT-BR defaults of {@link AuthFormLabels}. */
export const DEFAULT_AUTH_FORM_LABELS: AuthFormLabels = {
  divider: AUTH_MESSAGES['pt-BR'].divider,
  error: AUTH_MESSAGES['pt-BR'].error,
};

/** Default fields of `LoginForm` (pt-BR); spread to extend them. */
export const LOGIN_FIELDS = DEFAULTS['pt-BR'].fields.login;
/** Default fields of `SignUpForm`: name, e-mail, password with strength meter (pt-BR). */
export const SIGN_UP_FIELDS = DEFAULTS['pt-BR'].fields.signUp;
/** Default fields of `ForgotPasswordForm`: the e-mail with a helper line (pt-BR). */
export const FORGOT_PASSWORD_FIELDS = DEFAULTS['pt-BR'].fields.forgotPassword;
/** Default fields of `ResetPasswordForm`: new password and confirmation (pt-BR). */
export const RESET_PASSWORD_FIELDS = DEFAULTS['pt-BR'].fields.resetPassword;
