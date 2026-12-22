import { Linking } from 'react-native';

import { Button } from '../../shared/components/ui/Button';
import { Icon } from '../../shared/components/ui/Icon';
import { ThemedText } from '../../shared/components/ui/ThemedText';
import { useTheme } from '../../shared/hooks/useTheme';
import { StatusPage } from '../statusPage';

import type { MaintenancePageProps } from './types';

const DEFAULT_TITLE = 'Em manutenção';
const DEFAULT_DESCRIPTION =
  'Estamos realizando ajustes no serviço. Tente novamente em alguns instantes.';
const DEFAULT_RETRY_LABEL = 'Tentar de novo';
const DEFAULT_STATUS_LABEL = 'Ver status do serviço';

function formatUntil(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

/**
 * Full-screen maintenance screen with optional expected return timestamp,
 * retry action and external status page link.
 */
export function MaintenancePage({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  icon,
  until,
  onRetry,
  retryLabel = DEFAULT_RETRY_LABEL,
  statusUrl,
  statusLabel = DEFAULT_STATUS_LABEL,
  onError,
  style,
}: MaintenancePageProps) {
  const theme = useTheme();
  const resolvedIcon =
    icon === undefined ? <Icon name="wrench" size={32} color={theme.colors.accent} /> : icon;

  const handleOpenStatus = () => {
    if (!statusUrl) return;
    Promise.resolve(Linking.openURL(statusUrl)).catch((err) => {
      onError?.(err);
    });
  };

  return (
    <StatusPage
      style={style}
      tone="warning"
      icon={resolvedIcon}
      title={title}
      description={description}
      meta={
        until ? (
          <ThemedText type="caption" themeColor="textMuted">
            {`Previsão de retorno: ${formatUntil(until)}`}
          </ThemedText>
        ) : undefined
      }
      actions={
        onRetry || statusUrl ? (
          <>
            {onRetry ? (
              <Button label={retryLabel} onPress={onRetry} variant="primary" size="md" />
            ) : null}
            {statusUrl ? (
              <Button
                label={statusLabel}
                onPress={handleOpenStatus}
                variant="secondary"
                size="md"
              />
            ) : null}
          </>
        ) : undefined
      }
    />
  );
}
