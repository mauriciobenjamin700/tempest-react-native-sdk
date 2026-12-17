import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '@/shared/hooks';

import { EmptyState, ThemedText } from '../ui';
import { createStyles } from './styles.module';
import {
  type CameraBarcodeResult,
  useCameraLifecycle,
} from './useCameraLifecycle';

export type { CameraBarcodeResult };

export type CameraPreviewProps = {
  active?: boolean;
  facing?: 'back' | 'front';
  enableBarcodeScanner?: boolean;
  barcodeTypes?: string[];
  onBarcodeScanned?: (result: CameraBarcodeResult) => void;
  overlay?: ReactNode;
  unavailableTitle?: string;
  unavailableDescription?: string;
  style?: StyleProp<ViewStyle>;
};

const DEFAULT_UNAVAILABLE_TITLE = 'Câmera indisponível';
const DEFAULT_UNAVAILABLE_DESCRIPTION =
  'A pré-visualização da câmera não está disponível neste dispositivo ou ambiente.';

export function CameraPreview({
  active = true,
  facing = 'back',
  enableBarcodeScanner = false,
  barcodeTypes,
  onBarcodeScanned,
  overlay,
  unavailableTitle = DEFAULT_UNAVAILABLE_TITLE,
  unavailableDescription = DEFAULT_UNAVAILABLE_DESCRIPTION,
  style,
}: CameraPreviewProps) {
  const styles = useStyles(createStyles);
  const {
    CameraView,
    isAvailable,
    permissionStatus,
    isCameraActive,
    requestPermission,
    openSettings,
    barcodeScannerSettings,
    handleBarcodeScanned,
  } = useCameraLifecycle({
    active,
    enableBarcodeScanner,
    barcodeTypes,
    onBarcodeScanned,
  });

  if (!isAvailable || !CameraView) {
    return (
      <View style={[styles.container, style]}>
        <EmptyState
          title={unavailableTitle}
          description={unavailableDescription}
        />
      </View>
    );
  }

  if (permissionStatus === 'checking') {
    return (
      <View style={[styles.container, style]}>
        <View style={styles.statusContainer}>
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={styles.statusText}>
            Verificando câmera...
          </ThemedText>
        </View>
      </View>
    );
  }

  if (permissionStatus === 'blocked') {
    return (
      <View style={[styles.container, style]}>
        <EmptyState
          title="Acesso à câmera bloqueado"
          description="Habilite a permissão da câmera nas configurações do dispositivo para continuar."
          actionLabel="Abrir Configurações"
          onAction={openSettings}
        />
      </View>
    );
  }

  if (permissionStatus === 'undetermined' || permissionStatus === 'denied') {
    return (
      <View style={[styles.container, style]}>
        <EmptyState
          title="Permissão de câmera necessária"
          description="Permita o acesso à câmera para exibir a pré-visualização ao vivo."
          actionLabel="Permitir câmera"
          onAction={requestPermission}
        />
      </View>
    );
  }

  if (!isCameraActive) {
    return (
      <View style={[styles.container, style]}>
        <View style={styles.statusContainer}>
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={styles.statusText}>
            Câmera pausada
          </ThemedText>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <CameraView
        testID="camera-preview-view"
        style={styles.camera}
        facing={facing}
        barcodeScannerSettings={barcodeScannerSettings}
        onBarcodeScanned={handleBarcodeScanned}
      />
      {overlay ? (
        <View pointerEvents="box-none" style={styles.overlay}>
          {overlay}
        </View>
      ) : null}
    </View>
  );
}
