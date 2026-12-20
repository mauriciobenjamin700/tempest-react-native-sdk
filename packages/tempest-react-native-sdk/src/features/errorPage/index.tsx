import { View } from 'react-native';

import { ScreenLayout } from '../../layouts/ScreenLayout';
import { TempestApiError } from '../../services/http/errors';
import { Button } from '../../shared/components/ui/Button';
import { EmptyState } from '../../shared/components/ui/EmptyState';
import { Icon } from '../../shared/components/ui/Icon';
import { ThemedText } from '../../shared/components/ui/ThemedText';
import { useStyles } from '../../shared/hooks/useStyles';
import { useTheme } from '../../shared/hooks/useTheme';

import { ErrorDetails } from './ErrorDetails';
import { createStyles } from './styles.module';
import type { ErrorPageProps } from './types';

const DEFAULT_TITLE = 'Algo deu errado';
const DEFAULT_DESCRIPTION = 'Ocorreu um erro inesperado. Tente novamente em instantes.';
const DEFAULT_RETRY_LABEL = 'Tentar de novo';
const DEFAULT_HOME_LABEL = 'Voltar ao início';
const DEFAULT_COPY_LABEL = 'Copiar detalhes';
const DEFAULT_COPIED_LABEL = 'Copiado!';

function resolveStatus(error: Error | null | undefined, status?: number): number | undefined {
  if (typeof status === 'number') return status;
  if (error instanceof TempestApiError) return error.status;
  return undefined;
}

function defaultCopyForStatus(status?: number): { title: string; description: string } {
  if (status === 503) {
    return {
      title: 'Serviço indisponível',
      description: 'O serviço está temporariamente fora do ar. Tente novamente em instantes.',
    };
  }
  if (status !== undefined && status >= 500) {
    return {
      title: 'Erro no servidor',
      description: 'Não foi possível concluir a solicitação agora. Tente novamente.',
    };
  }
  return { title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION };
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
  retryLabel = DEFAULT_RETRY_LABEL,
  homeLabel = DEFAULT_HOME_LABEL,
  title,
  description,
  icon,
  status,
  showDetails = false,
  copyLabel = DEFAULT_COPY_LABEL,
  copiedLabel = DEFAULT_COPIED_LABEL,
  style,
}: ErrorPageProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const resolvedStatus = resolveStatus(error, status);
  const defaults = defaultCopyForStatus(resolvedStatus);
  const retryHandler = onRetry ?? reset;
  const resolvedIcon =
    icon === undefined ? (
      <Icon name="triangle-exclamation-point" size={32} color={theme.colors.danger} />
    ) : (
      icon
    );

  return (
    <ScreenLayout style={style} contentContainerStyle={styles.container}>
      <View style={styles.alert} testID="error-page-alert" accessibilityRole="alert" role="alert">
        {resolvedStatus !== undefined ? (
          <View style={styles.statusBadge}>
            <ThemedText type="caption" themeColor="textMuted">
              {`HTTP ${resolvedStatus}`}
            </ThemedText>
          </View>
        ) : null}
        <EmptyState
          icon={resolvedIcon}
          title={title ?? defaults.title}
          description={description ?? defaults.description}
        />
        {retryHandler || onGoHome ? (
          <View style={styles.actions}>
            {retryHandler ? (
              <Button label={retryLabel} onPress={retryHandler} variant="primary" size="md" />
            ) : null}
            {onGoHome ? (
              <Button label={homeLabel} onPress={onGoHome} variant="secondary" size="md" />
            ) : null}
          </View>
        ) : null}
        {showDetails && error ? (
          <ErrorDetails error={error} copyLabel={copyLabel} copiedLabel={copiedLabel} />
        ) : null}
      </View>
    </ScreenLayout>
  );
}
