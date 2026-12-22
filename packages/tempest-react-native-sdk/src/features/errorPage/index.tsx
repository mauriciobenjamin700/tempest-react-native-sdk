import { TempestApiError } from '../../services/http/errors';
import { Button } from '../../shared/components/ui/Button';
import { Icon } from '../../shared/components/ui/Icon';
import { ThemedText } from '../../shared/components/ui/ThemedText';
import { useTheme } from '../../shared/hooks/useTheme';
import { ERROR_PAGE_MESSAGES } from '../../services/i18n/messages/errorPage';
import { useTempestText } from '../../services/i18n/useTempestText';
import { StatusPage } from '../statusPage';

import { ErrorDetails } from './ErrorDetails';
import type { ErrorPageProps } from './types';

function resolveStatus(error: Error | null | undefined, status?: number): number | undefined {
  if (typeof status === 'number') return status;
  if (error instanceof TempestApiError) return error.status;
  return undefined;
}

type ErrorPageKey = keyof (typeof ERROR_PAGE_MESSAGES)['en'];

function defaultCopyKeys(status?: number): { title: ErrorPageKey; description: ErrorPageKey } {
  if (status === 503) {
    return { title: 'tempest.errorPage.unavailableTitle', description: 'tempest.errorPage.unavailableDescription' };
  }
  if (status !== undefined && status >= 500) {
    return { title: 'tempest.errorPage.serverTitle', description: 'tempest.errorPage.serverDescription' };
  }
  return { title: 'tempest.errorPage.title', description: 'tempest.errorPage.description' };
}

/**
 * Full-screen error page compatible with `<ErrorBoundary fallback={ErrorPage} />`.
 *
 * Technical details (message and stack trace) stay hidden unless `showDetails`
 * is explicitly enabled, avoiding accidental data leaks in production.
 *
 * @example
 * <ErrorBoundary fallback={(props) => <ErrorPage {...props} />}>
 *   <App />
 * </ErrorBoundary>
 */
export function ErrorPage({
  error,
  reset,
  onRetry,
  onGoHome,
  retryLabel,
  homeLabel,
  title,
  description,
  icon,
  status,
  showDetails = false,
  copyLabel,
  copiedLabel,
  locale,
  style,
}: ErrorPageProps) {
  const text = useTempestText(ERROR_PAGE_MESSAGES, locale);
  const theme = useTheme();
  const resolvedStatus = resolveStatus(error, status);
  const defaults = defaultCopyKeys(resolvedStatus);
  const retryHandler = onRetry ?? reset;
  const resolvedIcon =
    icon === undefined ? (
      <Icon name="triangle-exclamation-point" size={32} color={theme.colors.danger} />
    ) : (
      icon
    );

  return (
    <StatusPage
      style={style}
      testID="error-page-alert"
      alert
      tone="danger"
      icon={resolvedIcon}
      title={title ?? text.t(defaults.title)}
      description={description ?? text.t(defaults.description)}
      meta={
        resolvedStatus !== undefined ? (
          <ThemedText type="caption" themeColor="textMuted">
            {`HTTP ${resolvedStatus}`}
          </ThemedText>
        ) : undefined
      }
      actions={
        retryHandler || onGoHome ? (
          <>
            {retryHandler ? (
              <Button label={retryLabel ?? text.t('tempest.errorPage.retry')} onPress={retryHandler} variant="primary" size="md" />
            ) : null}
            {onGoHome ? (
              <Button label={homeLabel ?? text.t('tempest.errorPage.home')} onPress={onGoHome} variant="secondary" size="md" />
            ) : null}
          </>
        ) : undefined
      }
    >
      {showDetails && error ? (
        <ErrorDetails
          error={error}
          copyLabel={copyLabel ?? text.t('tempest.errorPage.copy')}
          copiedLabel={copiedLabel ?? text.t('tempest.errorPage.copied')}
        />
      ) : null}
    </StatusPage>
  );
}
