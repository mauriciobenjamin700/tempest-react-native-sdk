import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useStyles } from '../../hooks/useStyles';

import { EmptyState } from '../ui/EmptyState';
import { ThemedText } from '../ui/ThemedText';
import { createStyles } from './styles.module';
import type { CameraPreviewPermissionStatus } from './useCameraLifecycle';

type CameraPreviewGateProps = {
  unavailable: boolean;
  permissionStatus: CameraPreviewPermissionStatus;
  fallback?: ReactNode;
  unavailableTitle: string;
  unavailableDescription: string;
  requestPermission: () => void;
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
  requestPermission,
  openSettings,
}: CameraPreviewGateProps) {
  const styles = useStyles(createStyles);

  if (unavailable) {
    return fallback ?? <EmptyState title={unavailableTitle} description={unavailableDescription} />;
  }

  if (permissionStatus === 'blocked') {
    return (
      <EmptyState
        title="Acesso à câmera bloqueado"
        description="Habilite a permissão da câmera nas configurações do dispositivo para continuar."
        actionLabel="Abrir Configurações"
        onAction={openSettings}
      />
    );
  }

  if (permissionStatus === 'undetermined' || permissionStatus === 'denied') {
    return (
      <EmptyState
        title="Permissão de câmera necessária"
        description="Permita o acesso à câmera para exibir a pré-visualização ao vivo."
        actionLabel="Permitir câmera"
        onAction={requestPermission}
      />
    );
  }

  return (
    <View style={styles.statusContainer}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.statusText}>
        {permissionStatus === 'checking' ? 'Verificando câmera...' : 'Câmera pausada'}
      </ThemedText>
    </View>
  );
}
