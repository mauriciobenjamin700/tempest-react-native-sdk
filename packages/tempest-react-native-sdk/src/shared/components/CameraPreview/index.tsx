import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../hooks/useStyles';

import { CameraPreviewGate } from './CameraPreviewGate';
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

  if (!isAvailable || !CameraView || !isCameraActive) {
    return (
      <View style={[styles.container, style]}>
        <CameraPreviewGate
          unavailable={!isAvailable || !CameraView}
          permissionStatus={permissionStatus}
          fallback={fallback}
          unavailableTitle={unavailableTitle}
          unavailableDescription={unavailableDescription}
          requestPermission={requestPermission}
          openSettings={openSettings}
        />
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
