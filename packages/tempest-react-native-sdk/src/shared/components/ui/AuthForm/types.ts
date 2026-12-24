import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { TempestLocale } from '../../../../services/i18n/tempestLocale';

import type { AuthSchema } from './authSchemas';

/** Which SDK control renders a field. Same closed list as the web SDK. */
export type AuthFieldType = 'text' | 'email' | 'password' | 'phone' | 'cpf' | 'cnpj' | 'checkbox' | 'pin';

/** The value object a schema produces. */
export type AuthFormValues<TSchema extends AuthSchema<unknown>> =
  TSchema extends AuthSchema<infer T> ? T : never;

/** The field names a schema accepts. */
export type AuthFieldName<TSchema extends AuthSchema<unknown>> = Extract<keyof AuthFormValues<TSchema>, string>;

/**
 * What a field's `render` receives. Divergence: there is no react-hook-form
 * on native, so `field` is the SDK's own binding (`name`, `value`,
 * `onChange(value)`, `onBlur`) and `fieldState` carries `invalid` and `error`.
 */
export interface AuthFieldRenderProps {
  field: { name: string; value: unknown; onChange: (value: unknown) => void; onBlur: () => void };
  fieldState: { invalid: boolean; error?: { message: string } };
  error?: string;
  config: AuthField;
}

/** One entry of an auth form's `fields` list. Same API as the web SDK. */
export interface AuthField<TName extends string = string> {
  name: TName;
  /** Visible label. Rich content works for `checkbox`; keep it text elsewhere. */
  label: ReactNode;
  /** Control used to render it. Default `"text"`. */
  type?: AuthFieldType;
  placeholder?: string;
  /** `autoComplete` token; defaults per type (`email`, `current-password`, `tel`). */
  autoComplete?: string;
  /** Help text under the field, replaced by the error when there is one. */
  helperText?: ReactNode;
  required?: boolean;
  /** `password` only: show the strength meter. */
  showStrength?: boolean;
  /** `pin` only: number of cells. Default `6`. */
  length?: number;
  /** Render the control yourself. */
  render?: (props: AuthFieldRenderProps) => ReactNode;
}

/** Fixed sentences of {@link AuthFormProps}, PT-BR by default. */
export interface AuthFormLabels {
  divider: string;
  error: string;
}

/**
 * Props for `AuthForm`. Same API as the web SDK, except: `schema` is any
 * zod-compatible {@link AuthSchema}; `errorOptions` (`describeApiError`) is not
 * ported; `className` → `style`; `locale` is a native addition.
 */
export interface AuthFormProps<TSchema extends AuthSchema<unknown>> {
  schema: TSchema;
  fields: readonly AuthField<AuthFieldName<TSchema>>[];
  /**
   * Called with the validated values. Throw to fail: an error whose `fields`
   * map names fields of this form (a `TempestApiError` from `createApiClient`,
   * or an `HttpError` from `createHttpClient`)
   * marks those fields; any other error shows an alert above the form.
   */
  onSubmit: (values: AuthFormValues<TSchema>) => Promise<void> | void;
  submitLabel?: string;
  /** Initial values. Fields left out start as `""` (`false` for checkboxes). */
  defaultValues?: Partial<Record<AuthFieldName<TSchema>, unknown>>;
  /** Above the submit button. A bare string is wrapped in a `Text`. */
  beforeSubmit?: ReactNode;
  /** Below the form. A bare string is wrapped in a `Text`. */
  afterSubmit?: ReactNode;
  /** Social sign-in buttons, under a divider reading `labels.divider`. */
  social?: ReactNode;
  labels?: Partial<AuthFormLabels>;
  /** Called with every error `onSubmit` threw, after it is shown. */
  onError?: (error: unknown) => void;
  /** Language of the built-in sentences (`tempest.auth.*`). Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  style?: StyleProp<ViewStyle>;
}

/** Props every preset shares: `schema` and `fields` become optional. */
export interface AuthPresetProps<TSchema extends AuthSchema<unknown>>
  extends Omit<AuthFormProps<TSchema>, 'schema' | 'fields' | 'labels' | 'beforeSubmit' | 'afterSubmit'> {
  schema?: TSchema;
  fields?: readonly AuthField<AuthFieldName<TSchema>>[];
}
