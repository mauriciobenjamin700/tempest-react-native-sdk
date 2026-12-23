import type { ReactNode } from 'react';
import { View } from 'react-native';

import { CAMERA_PREVIEW_MESSAGES } from '../../../services/i18n/messages/cameraPreview';
import { type TempestLocale, useTempestText } from '../../../services/i18n/useTempestText';
import { useStyles } from '../../hooks/useStyles';

import { EmptyState } from '../ui/EmptyState';
import { ThemedText } from '../ui/ThemedText';
import { createStyles } from './styles.module';
import type { CameraPreviewLabels } from './types';
import type { CameraPreviewPermissionStatus } from './useCameraLifecycle';

type CameraPreviewGateProps = {
  unavailable: boolean;
  permissionStatus: CameraPreviewPermissionStatus;
  fallback?: ReactNode;
  unavailableTitle?: string;
  unavailableDescription?: string;
  labels?: Partial<CameraPreviewLabels>;
  locale?: TempestLocale;
  requestPermission: () => void | Promise<void>;
  openSettings: () => void;
};

/**
 * What `CameraPreview` shows in place of the live camera, in priority order:
 * unavailable (or `fallback`), checking, blocked, permission request, then
 * paused (inactive or app in background).
 */
export function CameraPreviewGate({
  unavailable,
  permissionStatus,
  fallback,
  unavailableTitle,
  unavailableDescription,
  labels,
  locale,
  requestPermission,
  openSettings,
}: CameraPreviewGateProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(CAMERA_PREVIEW_MESSAGES, locale);
  const label = (key: keyof CameraPreviewLabels): string => labels?.[key] ?? text.t(`tempest.cameraPreview.${key}`);

  if (unavailable) {
    return fallback ?? (
        <EmptyState
          title={unavailableTitle ?? text.t('tempest.cameraPreview.unavailableTitle')}
          description={unavailableDescription ?? text.t('tempest.cameraPreview.unavailableDescription')}
        />
      );
  }

  if (permissionStatus === 'blocked') {
    return (
      <EmptyState
        title={label('blockedTitle')}
        description={label('blockedDescription')}
        actionLabel={label('openSettings')}
        onAction={openSettings}
      />
    );
  }

  if (permissionStatus === 'undetermined' || permissionStatus === 'denied') {
    return (
      <EmptyState
        title={label('permissionTitle')}
        description={label('permissionDescription')}
        actionLabel={label('allow')}
        onAction={() => void requestPermission()}
      />
    );
  }

  return (
    <View style={styles.statusContainer}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.statusText}>
        {label(permissionStatus === 'checking' ? 'checking' : 'paused')}
      </ThemedText>
    </View>
  );
}
