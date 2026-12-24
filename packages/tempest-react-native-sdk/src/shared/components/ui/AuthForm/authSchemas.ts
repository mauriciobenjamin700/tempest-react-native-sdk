import type { TempestLocale } from '../../../../services/i18n/tempestLocale';

import { builtInAuthText } from './authMessages';

/** One validation problem, located by field path. Same shape as a zod issue. */
export interface AuthSchemaIssue {
  path: readonly PropertyKey[];
  message: string;
}

/** What `safeParse` returns. Same shape as zod's `SafeParseResult`. */
export type AuthSchemaResult<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: readonly AuthSchemaIssue[] } };

/**
 * Anything with a zod-compatible `safeParse`. A zod schema satisfies it, so an
 * app that already uses zod passes its own schema unchanged; the presets ship
 * dependency-free validators with the same contract (zod is not a dependency
 * of this SDK, which is why `schema` is this interface rather than
 * `z.ZodTypeAny`).
 */
export interface AuthSchema<T> {
  safeParse: (input: unknown) => AuthSchemaResult<T>;
}

/** Sentences the auth schemas report, one per rule. Same keys as the web SDK. */
export interface AuthSchemaMessages {
  emailRequired: string;
  emailInvalid: string;
  passwordMin: string;
  nameRequired: string;
  confirmPassword: string;
  passwordMismatch: string;
}

const PT_BR = builtInAuthText('pt-BR');
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function fail<T>(message: string, path: PropertyKey[] = []): AuthSchemaResult<T> {
  return { success: false, error: { issues: [{ path, message }] } };
}

/**
 * An e-mail field: trimmed and lower-cased before it is validated, with its
 * own sentence for an empty value. Same rules as the web SDK `authEmail`.
 */
export function authEmail(
  messages: Pick<AuthSchemaMessages, 'emailRequired' | 'emailInvalid'> = PT_BR
): AuthSchema<string> {
  return {
    safeParse: (input) => {
      const value = String(input ?? '').trim().toLowerCase();
      if (value === '') return fail(messages.emailRequired);
      return EMAIL.test(value) ? { success: true, data: value } : fail(messages.emailInvalid);
    },
  };
}

/** A password of at least 8 characters, like the web SDK `authPassword`. */
export function authPassword(message: string = PT_BR.passwordMin): AuthSchema<string> {
  return {
    safeParse: (input) => {
      const value = String(input ?? '');
      return value.length >= 8 ? { success: true, data: value } : fail(message);
    },
  };
}

function minText(min: number, message: string, trim: boolean): AuthSchema<string> {
  return {
    safeParse: (input) => {
      const value = trim ? String(input ?? '').trim() : String(input ?? '');
      return value.length >= min ? { success: true, data: value } : fail(message);
    },
  };
}

/**
 * Builds the schema of a whole form from one schema per field — the same
 * helper the presets are made of, so a custom `AuthForm` (a magic link, an
 * account-type step) needs no hand-written `safeParse`.
 *
 * Each field schema reads `input[key]`; its issues are moved under `key`
 * (an `authEmail()` issue at `[]` lands at `['email']`), which is the field
 * `AuthForm` shows the message on. `refine` runs only once every field
 * passed, with the parsed values, for rules across fields (a confirmation
 * that must match); its issue carries its own `path`.
 *
 * Native addition: the web SDK builds these with zod's `z.object`; zod is not
 * a dependency here, so this is the dependency-free equivalent. A zod schema
 * still works as `schema` unchanged.
 *
 * @param shape - One schema per field, keyed by field name.
 * @param refine - Optional cross-field rule; return an issue or `null`.
 * @returns The object schema.
 */
export function authObject<T>(
  shape: { [K in keyof T]: AuthSchema<T[K]> },
  refine?: (values: T) => AuthSchemaIssue | null
): AuthSchema<T> {
  return {
    safeParse: (input) => {
      const source = (input ?? {}) as Record<string, unknown>;
      const data = {} as T;
      const issues: AuthSchemaIssue[] = [];
      for (const key of Object.keys(shape) as (keyof T & string)[]) {
        const result = shape[key].safeParse(source[key]);
        if (result.success) data[key] = result.data;
        else issues.push(...result.error.issues.map((issue) => ({ ...issue, path: [key, ...issue.path] })));
      }
      if (issues.length === 0 && refine) {
        const issue = refine(data);
        if (issue) issues.push(issue);
      }
      return issues.length > 0 ? { success: false, error: { issues } } : { success: true, data };
    },
  };
}

/**
 * The four preset schemas, worded in the given language. Same shapes and rules
 * as the web SDK; the mismatch of `resetPassword` lands on `confirmPassword`.
 *
 * Divergence: besides the sentences, a locale tag is accepted
 * (`createAuthSchemas('en')`), which picks the SDK's built-in sentences in
 * that language (English for `en`/`en-*`, pt-BR otherwise) without reading
 * an `I18nProvider` catalog.
 *
 * @param source - The sentences, or a locale tag. Default pt-BR.
 */
export function createAuthSchemas(source: AuthSchemaMessages | TempestLocale = PT_BR) {
  const messages: AuthSchemaMessages = typeof source === 'string' ? builtInAuthText(source) : source;
  return {
    login: authObject<{ email: string; password: string }>({
      email: authEmail(messages),
      password: authPassword(messages.passwordMin),
    }),
    signUp: authObject<{ name: string; email: string; password: string }>({
      name: minText(3, messages.nameRequired, true),
      email: authEmail(messages),
      password: authPassword(messages.passwordMin),
    }),
    forgotPassword: authObject<{ email: string }>({ email: authEmail(messages) }),
    resetPassword: authObject<{ password: string; confirmPassword: string }>(
      {
        password: authPassword(messages.passwordMin),
        confirmPassword: minText(1, messages.confirmPassword, false),
      },
      (values) =>
        values.password === values.confirmPassword
          ? null
          : { path: ['confirmPassword'], message: messages.passwordMismatch }
    ),
  };
}

/** The schemas of {@link createAuthSchemas}. */
export type AuthSchemas = ReturnType<typeof createAuthSchemas>;

const PT_BR_SCHEMAS: AuthSchemas = createAuthSchemas();

/** Default schema of `LoginForm`: normalized e-mail + password of 8+ characters. */
export const loginSchema: AuthSchemas['login'] = PT_BR_SCHEMAS.login;
/** Default schema of `SignUpForm`: name, e-mail and password. */
export const signUpSchema: AuthSchemas['signUp'] = PT_BR_SCHEMAS.signUp;
/** Default schema of `ForgotPasswordForm`: the e-mail the reset link goes to. */
export const forgotPasswordSchema: AuthSchemas['forgotPassword'] = PT_BR_SCHEMAS.forgotPassword;
/** Default schema of `ResetPasswordForm`: new password and its confirmation. */
export const resetPasswordSchema: AuthSchemas['resetPassword'] = PT_BR_SCHEMAS.resetPassword;
