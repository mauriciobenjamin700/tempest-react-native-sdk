import { useEffect } from 'react';
import { Linking } from 'react-native';

import { ScreenLayout } from '../../layouts/ScreenLayout';
import { EmptyState } from '../../shared/components/ui/EmptyState';
import { useStyles } from '../../shared/hooks/useStyles';

import { DEFAULT_PERMISSION_COPY } from './defaults';
import { createStyles } from './styles.module';
import type { PermissionPageProps } from './types';
import { usePermissionStatus } from './usePermissionStatus';

const DEFAULT_ALLOW_LABEL = 'Permitir';
const DEFAULT_SETTINGS_LABEL = 'Abrir ajustes';

/**
 * Full-screen permission gate that explains why access is needed, requests the
 * system permission and links to app settings when permanently denied.
 *
 * Re-checks permission status automatically when the app returns to the
 * foreground (`AppState` `active`).
 *
 * @example
 * <PermissionPage permission="camera">
 *   <CameraScreen />
 * </PermissionPage>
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
  const { status, canAskAgain, granted, request } = usePermissionStatus(permission);
  const defaults = DEFAULT_PERMISSION_COPY[permission];
  const needsSettings = status === 'denied' && !canAskAgain;

  useEffect(() => {
    if (granted) {
      onGranted?.();
    }
  }, [granted, onGranted]);

  if (granted) {
    return <>{children ?? null}</>;
  }

  return (
    <ScreenLayout style={style} contentContainerStyle={styles.container}>
      <EmptyState
        icon={icon}
        title={title ?? defaults.title}
        description={
          rationale ?? (needsSettings ? defaults.deniedRationale : defaults.rationale)
        }
        actionLabel={needsSettings ? settingsLabel : allowLabel}
        onAction={needsSettings ? () => void Linking.openSettings() : () => void request()}
      />
    </ScreenLayout>
  );
}
