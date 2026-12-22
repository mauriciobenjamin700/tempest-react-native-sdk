import { useEffect, useRef } from 'react';
import { ActivityIndicator, Linking } from 'react-native';

import { ScreenLayout } from '../../layouts/ScreenLayout';
import { PERMISSION_PAGE_MESSAGES } from '../../services/i18n/messages/permissionPage';
import { useTempestText } from '../../services/i18n/useTempestText';
import { type IconName } from '../../services/icons/names';
import { EmptyState } from '../../shared/components/ui/EmptyState';
import { Icon } from '../../shared/components/ui/Icon';
import { useStyles } from '../../shared/hooks/useStyles';
import { useTheme } from '../../shared/hooks/useTheme';

import { createStyles } from './styles.module';
import type { PermissionKind, PermissionPageProps } from './types';
import { usePermissionStatus } from './usePermissionStatus';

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
  allowLabel,
  settingsLabel,
  errorTitle,
  errorDescription,
  retryLabel,
  locale,
  style,
}: PermissionPageProps) {
  const text = useTempestText(PERMISSION_PAGE_MESSAGES, locale);
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const { status, canAskAgain, granted, isLoading, error, request, refresh } =
    usePermissionStatus(permission);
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
          title={errorTitle ?? text.t('tempest.permission.errorTitle')}
          description={errorDescription ?? text.t('tempest.permission.errorDescription')}
          actionLabel={retryLabel ?? text.t('tempest.permission.retry')}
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
        title={title ?? text.t(`tempest.permission.${permission}.title`)}
        description={
          rationale ?? text.t(`tempest.permission.${permission}.${needsSettings ? 'denied' : 'rationale'}`)
        }
        actionLabel={
          needsSettings
            ? (settingsLabel ?? text.t('tempest.permission.settings'))
            : (allowLabel ?? text.t('tempest.permission.allow'))
        }
        onAction={needsSettings ? handleOpenSettings : () => void request()}
      />
    </ScreenLayout>
  );
}
