import { useEffect, useRef } from 'react';
import { ActivityIndicator, Linking } from 'react-native';

import { type IconName } from '../../services/icons/names';
import { ScreenLayout } from '../../layouts/ScreenLayout';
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
 * Waits for the initial status check before rendering the prompt, surfaces
 * module errors cleanly, and fires `onGranted` only on the transition to
 * granted.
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
          title={title ?? defaults.title}
          description={error.message}
          actionLabel="Tentar de novo"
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
