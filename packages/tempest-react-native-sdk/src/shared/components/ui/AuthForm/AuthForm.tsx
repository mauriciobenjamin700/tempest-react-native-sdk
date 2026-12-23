import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { Alert } from '../Alert';
import { Button } from '../Button';
import { AuthDivider } from './AuthLinks';
import { AuthFieldControl } from './AuthFieldControl';
import { useAuthDefaults } from './authDefaults';
import type { AuthSchema } from './authSchemas';
import { createStyles } from './styles.module';
import type { AuthField, AuthFormProps } from './types';
import { useAuthFormState } from './useAuthFormState';

/**
 * A complete auth form generated from a list of field configs and a schema:
 * one SDK control per field with its error, a submit button disabled while
 * `onSubmit` runs, and server field errors mapped back onto the fields.
 *
 * Errors thrown by `onSubmit` are shown, never re-thrown: an error with a
 * `fields` map (a `TempestApiError` from `createApiClient` or an `HttpError`
 * from `createHttpClient`) marks the declared
 * fields it names; anything else shows an `Alert` above the fields. An
 * `AbortError` or a cancelled `HttpError` (`isCancelledError`) shows nothing;
 * unlike the web SDK, a `SessionSupersededError` or
 * `ResumableUploadSupersededError` still shows the alert. `onError` receives
 * every error.
 *
 * Divergences from the web SDK: no react-hook-form/zod dependency (validation
 * runs on submit, then on every change), no `describeApiError` wording, and a
 * native `locale` prop. Sentences come from the `tempest.auth.*` catalog keys
 * of the `I18nProvider`, else the built-in table (pt-BR by default).
 *
 * @example
 * <AuthForm
 *   schema={schema}
 *   fields={[{ name: 'email', type: 'email', label: 'E-mail' }]}
 *   submitLabel="Continuar"
 *   onSubmit={async (values) => { await api.post('/auth/magic-link', { body: values }); }}
 * />
 */
export function AuthForm<TSchema extends AuthSchema<unknown>>({
  schema,
  fields,
  onSubmit,
  submitLabel,
  defaultValues,
  beforeSubmit,
  afterSubmit,
  social,
  labels,
  onError,
  locale,
  style,
}: AuthFormProps<TSchema>): ReactNode {
  const styles = useStyles(createStyles);
  const { t } = useAuthDefaults(locale);
  const text = { divider: t.divider, error: t.error, ...labels };
  const form = useAuthFormState({
    schema,
    fields: fields as readonly AuthField[],
    defaultValues,
    onSubmit: onSubmit as (values: never) => Promise<void> | void,
    onError,
    fallbackError: text.error,
  });

  return (
    <View style={[styles.form, style]} role="form">
      {form.failure !== null ? <Alert variant="danger" description={form.failure} /> : null}
      {(fields as readonly AuthField[]).map((field) => (
        <AuthFieldControl
          key={field.name}
          config={field}
          value={form.values[field.name]}
          error={form.errors[field.name]}
          onChange={(value) => form.setValue(field.name, value)}
        />
      ))}
      {renderTextChildren(beforeSubmit, styles.hintText)}
      <Button
        label={submitLabel ?? t.submit}
        size="lg"
        disabled={form.submitting}
        accessibilityState={{ busy: form.submitting, disabled: form.submitting }}
        onPress={() => void form.submit()}
      />
      {social !== undefined ? (
        <>
          <AuthDivider label={text.divider} />
          <View style={styles.social}>{renderTextChildren(social, styles.hintText)}</View>
        </>
      ) : null}
      {renderTextChildren(afterSubmit, styles.hintText)}
    </View>
  );
}
