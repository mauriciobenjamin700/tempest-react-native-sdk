import { useEffect, useRef } from 'react';
import { ActivityIndicator, Linking } from 'react-native';

import { ScreenLayout } from '../../layouts/ScreenLayout';
import { type IconName } from '../../services/icons/names';
import { EmptyState } from '../../shared/components/ui/EmptyState';
import { Icon } from '../../shared/components/ui/Icon';
import { useStyles } from '../../shared/hooks/useStyles';
import { useTheme } from '../../shared/hooks/useTheme';

import { DEFAULT_PERMISSION_COPY } from './defaults';
import { createStyles } from './styles.module';
import type { PermissionKind, PermissionPageProps } from './types';
import { usePermissionStatus } from './usePermissionStatus';

const DEFAULT_ALLOW_LABEL = 'Permitir';
const DEFAULT_SETTINGS_LABEL = 'Abrir ajustes';
const DEFAULT_RETRY_LABEL = 'Tentar de novo';
const DEFAULT_ERROR_TITLE = 'Não foi possível verificar a permissão';
const DEFAULT_ERROR_DESCRIPTION =
  'Ocorreu um erro ao consultar o acesso deste recurso. Tente novamente.';

const DEFAULT_PERMISSION_ICONS: Record<PermissionKind, IconName> = {
  camera: 'camera',
  microphone: 'mic',
  location: 'map-pin',
  notifications: 'bell',
};

/**
 * Full-screen permission gate that explains why access is needed, requests the
 * system permission and links to app settings when permanently denied.
 *
 * Shows a loading spinner only during the initial check so foreground
 * revalidations never flicker. Technical errors are logged only in `__DEV__`,
 * while users see friendly configurable copy.
 */
export function PermissionPage({
  permission,
  children,
  onGranted,
  title,
  rationale,
  icon,
  allowLabel = DEFAULT_ALLOW_LABEL,
  settingsLabel = DEFAULT_SETTINGS_LABEL,
  errorTitle = DEFAULT_ERROR_TITLE,
  errorDescription = DEFAULT_ERROR_DESCRIPTION,
  retryLabel = DEFAULT_RETRY_LABEL,
  style,
}: PermissionPageProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const { status, canAskAgain, granted, isLoading, error, request, refresh } =
    usePermissionStatus(permission);
  const defaults = DEFAULT_PERMISSION_COPY[permission];
  const needsSettings = status === 'denied' && !canAskAgain;
  const wasGrantedRef = useRef(false);

  useEffect(() => {
    if (error && __DEV__) {
      console.warn('[PermissionPage] Failed to check permission.', error);
    }
  }, [error]);

  useEffect(() => {
    if (granted && !wasGrantedRef.current) {
      wasGrantedRef.current = true;
      onGranted?.();
      return;
    }
    if (!granted) {
      wasGrantedRef.current = false;
    }
  }, [granted, onGranted]);

  if (granted) {
    return <>{children ?? null}</>;
  }

  if (isLoading && !error) {
    return (
      <ScreenLayout style={style} contentContainerStyle={styles.container}>
        <ActivityIndicator testID="permission-loading" color={theme.colors.accent} />
      </ScreenLayout>
    );
  }

  const resolvedIcon =
    icon === undefined ? (
      <Icon name={DEFAULT_PERMISSION_ICONS[permission]} size={32} color={theme.colors.accent} />
    ) : (
      icon
    );

  if (error) {
    return (
      <ScreenLayout style={style} contentContainerStyle={styles.container}>
        <EmptyState
          icon={resolvedIcon}
          title={errorTitle}
          description={errorDescription}
          actionLabel={retryLabel}
          onAction={() => void refresh()}
        />
      </ScreenLayout>
    );
  }

  const handleOpenSettings = () => {
    Promise.resolve(Linking.openSettings()).catch(() => undefined);
  };

  return (
    <ScreenLayout style={style} contentContainerStyle={styles.container}>
      <EmptyState
        icon={resolvedIcon}
        title={title ?? defaults.title}
        description={
          rationale ?? (needsSettings ? defaults.deniedRationale : defaults.rationale)
        }
        actionLabel={needsSettings ? settingsLabel : allowLabel}
        onAction={needsSettings ? handleOpenSettings : () => void request()}
      />
    </ScreenLayout>
  );
}
