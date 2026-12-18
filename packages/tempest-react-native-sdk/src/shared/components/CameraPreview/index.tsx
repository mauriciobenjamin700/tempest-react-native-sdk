import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../hooks/useStyles';

import { EmptyState } from '../ui/EmptyState';
import { ThemedText } from '../ui/ThemedText';
import { createStyles } from './styles.module';
import {
  type CameraBarcodeBounds,
  type CameraBarcodePoint,
  type CameraBarcodeResult,
  useCameraLifecycle,
} from './useCameraLifecycle';

export type { CameraBarcodeBounds, CameraBarcodePoint, CameraBarcodeResult };

export type CameraPreviewProps = {
  active?: boolean;
  facing?: 'back' | 'front';
  enableBarcodeScanner?: boolean;
  barcodeTypes?: string[];
  onBarcodeScanned?: (result: CameraBarcodeResult) => void;
  overlay?: ReactNode;
  /** Turns the torch on while the preview is live. */
  enableTorch?: boolean;
  /** Rendered instead of the "camera unavailable" state, e.g. a manual-entry field. */
  fallback?: ReactNode;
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
  enableTorch = false,
  fallback,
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
        {fallback ?? <EmptyState title={unavailableTitle} description={unavailableDescription} />}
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
        enableTorch={enableTorch}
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
