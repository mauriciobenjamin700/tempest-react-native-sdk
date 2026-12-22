import { Linking } from 'react-native';

import { Button } from '../../shared/components/ui/Button';
import { Icon } from '../../shared/components/ui/Icon';
import { ThemedText } from '../../shared/components/ui/ThemedText';
import { useTheme } from '../../shared/hooks/useTheme';
import { MAINTENANCE_PAGE_MESSAGES } from '../../services/i18n/messages/maintenancePage';
import { useTempestText } from '../../services/i18n/useTempestText';
import { StatusPage } from '../statusPage';

import type { MaintenancePageProps } from './types';

function formatUntil(value: Date | string, locale: string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  try {
    return new Intl.DateTimeFormat(locale, {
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
  title,
  description,
  icon,
  until,
  onRetry,
  retryLabel,
  statusUrl,
  statusLabel,
  onError,
  locale,
  style,
}: MaintenancePageProps) {
  const text = useTempestText(MAINTENANCE_PAGE_MESSAGES, locale);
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
      title={title ?? text.t('tempest.maintenance.title')}
      description={description ?? text.t('tempest.maintenance.description')}
      meta={
        until ? (
          <ThemedText type="caption" themeColor="textMuted">
            {text.t('tempest.maintenance.until', { date: formatUntil(until, text.locale) })}
          </ThemedText>
        ) : undefined
      }
      actions={
        onRetry || statusUrl ? (
          <>
            {onRetry ? (
              <Button label={retryLabel ?? text.t('tempest.maintenance.retry')} onPress={onRetry} variant="primary" size="md" />
            ) : null}
            {statusUrl ? (
              <Button
                label={statusLabel ?? text.t('tempest.maintenance.status')}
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
