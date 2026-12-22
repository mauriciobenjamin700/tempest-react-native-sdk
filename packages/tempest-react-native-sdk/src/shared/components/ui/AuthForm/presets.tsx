import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { AuthForm } from './AuthForm';
import { AuthLink, AuthPrompt } from './AuthLinks';
import { useAuthDefaults } from './authDefaults';
import type { AuthSchema, AuthSchemas } from './authSchemas';
import { createStyles } from './styles.module';
import type { AuthField, AuthFieldName, AuthFormLabels, AuthPresetProps } from './types';

type Fields<TSchema extends AuthSchema<unknown>> = readonly AuthField<AuthFieldName<TSchema>>[];

/** Sentences of {@link LoginForm}. */
export interface LoginFormLabels extends AuthFormLabels {
  forgotPassword: string;
  signUpPrompt: string;
  signUp: string;
}
/** Routes the login form links to; each link renders only when set. */
export interface LoginFormLinks {
  forgotPassword?: string;
  signUp?: string;
}
/** Props for {@link LoginForm}. Same API as the web SDK. */
export interface LoginFormProps<TSchema extends AuthSchema<unknown> = AuthSchemas['login']>
  extends AuthPresetProps<TSchema> {
  links?: LoginFormLinks;
  labels?: Partial<LoginFormLabels>;
}

/**
 * Sign-in form: e-mail and password, "forgot password" link, sign-up line and
 * a slot for social buttons. Links are Expo Router routes (`/recuperar`).
 *
 * @example
 * <LoginForm onSubmit={signIn} links={{ forgotPassword: '/recuperar', signUp: '/cadastro' }} />
 */
export function LoginForm<TSchema extends AuthSchema<unknown> = AuthSchemas['login']>({
  schema,
  fields,
  links,
  labels,
  submitLabel,
  ...props
}: LoginFormProps<TSchema>): ReactNode {
  const styles = useStyles(createStyles);
  const { t, schemas, fields: defaults } = useAuthDefaults(props.locale);
  const text = { forgotPassword: t.forgotPassword, signUpPrompt: t.signUpPrompt, signUp: t.signUp, ...labels };
  return (
    <AuthForm<TSchema>
      {...props}
      schema={schema ?? (schemas.login as unknown as TSchema)}
      fields={fields ?? (defaults.login as unknown as Fields<TSchema>)}
      labels={labels}
      submitLabel={submitLabel ?? t.signIn}
      beforeSubmit={
        links?.forgotPassword !== undefined ? (
          <AuthLink to={links.forgotPassword} style={styles.forgot}>
            {text.forgotPassword}
          </AuthLink>
        ) : null
      }
      afterSubmit={<AuthPrompt prompt={text.signUpPrompt} label={text.signUp} to={links?.signUp} />}
    />
  );
}

/** Sentences of {@link SignUpForm}. */
export interface SignUpFormLabels extends AuthFormLabels {
  signInPrompt: string;
  signIn: string;
}
/** Routes the sign-up form links to. */
export interface SignUpFormLinks {
  signIn?: string;
}
/** Props for {@link SignUpForm}. Same API as the web SDK. */
export interface SignUpFormProps<TSchema extends AuthSchema<unknown> = AuthSchemas['signUp']>
  extends AuthPresetProps<TSchema> {
  links?: SignUpFormLinks;
  labels?: Partial<SignUpFormLabels>;
}

/**
 * Sign-up form: name, e-mail and password (with strength meter) plus the
 * "Já tem uma conta?" line. For extra fields pass `fields` and a schema (a zod
 * `signUpSchema.extend(...)` works, since any `safeParse` schema is accepted).
 */
export function SignUpForm<TSchema extends AuthSchema<unknown> = AuthSchemas['signUp']>({
  schema,
  fields,
  links,
  labels,
  submitLabel,
  ...props
}: SignUpFormProps<TSchema>): ReactNode {
  const { t, schemas, fields: defaults } = useAuthDefaults(props.locale);
  const text = { signInPrompt: t.signInPrompt, signIn: t.signIn, ...labels };
  return (
    <AuthForm<TSchema>
      {...props}
      schema={schema ?? (schemas.signUp as unknown as TSchema)}
      fields={fields ?? (defaults.signUp as unknown as Fields<TSchema>)}
      labels={labels}
      submitLabel={submitLabel ?? t.createAccount}
      afterSubmit={<AuthPrompt prompt={text.signInPrompt} label={text.signIn} to={links?.signIn} />}
    />
  );
}

/** Sentences of {@link ForgotPasswordForm}. */
export interface ForgotPasswordFormLabels extends AuthFormLabels {
  signInPrompt: string;
  signIn: string;
}
/** Routes the forgot-password form links to. */
export interface ForgotPasswordFormLinks {
  signIn?: string;
}
/** Props for {@link ForgotPasswordForm}. Same API as the web SDK. */
export interface ForgotPasswordFormProps<TSchema extends AuthSchema<unknown> = AuthSchemas['forgotPassword']>
  extends AuthPresetProps<TSchema> {
  links?: ForgotPasswordFormLinks;
  labels?: Partial<ForgotPasswordFormLabels>;
}

/** "Forgot password" form: the e-mail the reset link goes to. */
export function ForgotPasswordForm<TSchema extends AuthSchema<unknown> = AuthSchemas['forgotPassword']>({
  schema,
  fields,
  links,
  labels,
  submitLabel,
  ...props
}: ForgotPasswordFormProps<TSchema>): ReactNode {
  const { t, schemas, fields: defaults } = useAuthDefaults(props.locale);
  const text = { signInPrompt: t.rememberedPrompt, signIn: t.signIn, ...labels };
  return (
    <AuthForm<TSchema>
      {...props}
      schema={schema ?? (schemas.forgotPassword as unknown as TSchema)}
      fields={fields ?? (defaults.forgotPassword as unknown as Fields<TSchema>)}
      labels={labels}
      submitLabel={submitLabel ?? t.sendLink}
      afterSubmit={<AuthPrompt prompt={text.signInPrompt} label={text.signIn} to={links?.signIn} />}
    />
  );
}

/** Sentences of {@link ResetPasswordForm}. */
export interface ResetPasswordFormLabels extends AuthFormLabels {
  signInPrompt: string;
  signIn: string;
  hints: string;
}
/** Routes the reset-password form links to. */
export interface ResetPasswordFormLinks {
  signIn?: string;
}
/** Props for {@link ResetPasswordForm}. Same API as the web SDK. */
export interface ResetPasswordFormProps<TSchema extends AuthSchema<unknown> = AuthSchemas['resetPassword']>
  extends AuthPresetProps<TSchema> {
  /** Password requirements listed above the submit button. */
  hints?: ReactNode[];
  links?: ResetPasswordFormLinks;
  labels?: Partial<ResetPasswordFormLabels>;
}

/**
 * "Choose a new password" form: password and confirmation, the mismatch
 * reported under the confirmation. The reset token (from the deep link) is
 * added by the app in `onSubmit`.
 */
export function ResetPasswordForm<TSchema extends AuthSchema<unknown> = AuthSchemas['resetPassword']>({
  schema,
  fields,
  hints,
  links,
  labels,
  submitLabel,
  ...props
}: ResetPasswordFormProps<TSchema>): ReactNode {
  const styles = useStyles(createStyles);
  const { t, schemas, fields: defaults } = useAuthDefaults(props.locale);
  const text = { signInPrompt: t.rememberedPrompt, signIn: t.signIn, hints: t.hints, ...labels };
  return (
    <AuthForm<TSchema>
      {...props}
      schema={schema ?? (schemas.resetPassword as unknown as TSchema)}
      fields={fields ?? (defaults.resetPassword as unknown as Fields<TSchema>)}
      labels={labels}
      submitLabel={submitLabel ?? t.resetPassword}
      beforeSubmit={
        hints !== undefined && hints.length > 0 ? (
          <View style={styles.hints} role="list" accessibilityLabel={text.hints}>
            {hints.map((hint, index) => (
              <View key={index} role="listitem">
                {renderTextChildren(hint, (content) => <Text style={styles.hintText}>{`• `}{content}</Text>)}
              </View>
            ))}
          </View>
        ) : null
      }
      afterSubmit={<AuthPrompt prompt={text.signInPrompt} label={text.signIn} to={links?.signIn} />}
    />
  );
}
