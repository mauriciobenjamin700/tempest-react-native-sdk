import { Linking, View } from 'react-native';

import { ScreenLayout } from '../../layouts/ScreenLayout';
import { Button } from '../../shared/components/ui/Button';
import { EmptyState } from '../../shared/components/ui/EmptyState';
import { ThemedText } from '../../shared/components/ui/ThemedText';
import { useStyles } from '../../shared/hooks/useStyles';

import { createStyles } from './styles.module';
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
  style,
}: MaintenancePageProps) {
  const styles = useStyles(createStyles);

  return (
    <ScreenLayout style={style} contentContainerStyle={styles.container}>
      <EmptyState icon={icon} title={title} description={description} />
      {until ? (
        <View style={styles.metaBadge}>
          <ThemedText type="caption" themeColor="textMuted">
            {`Previsão de retorno: ${formatUntil(until)}`}
          </ThemedText>
        </View>
      ) : null}
      {onRetry || statusUrl ? (
        <View style={styles.actions}>
          {onRetry ? (
            <Button label={retryLabel} onPress={onRetry} variant="primary" size="md" />
          ) : null}
          {statusUrl ? (
            <Button
              label={statusLabel}
              onPress={() => void Linking.openURL(statusUrl)}
              variant="secondary"
              size="md"
            />
          ) : null}
        </View>
      ) : null}
    </ScreenLayout>
  );
}
