import { View } from 'react-native';

import { useStyles } from '../../hooks/useStyles';

import { CameraPreviewGate } from './CameraPreviewGate';
import { createStyles } from './styles.module';
import type { CameraPreviewProps } from './types';
import { useCameraCapture } from './useCameraCapture';
import {
  type CameraBarcodeBounds,
  type CameraBarcodePoint,
  type CameraBarcodeResult,
  useCameraLifecycle,
} from './useCameraLifecycle';

export type { CameraBarcodeBounds, CameraBarcodePoint, CameraBarcodeResult, CameraPreviewProps };
export {
  CameraCaptureError,
  type CameraCaptureErrorCode,
  type CameraFlashMode,
  type CameraPicture,
  type CameraPreviewHandle,
  type CameraTakePictureOptions,
} from './cameraCapture';

const DEFAULT_UNAVAILABLE_TITLE = 'Câmera indisponível';
const DEFAULT_UNAVAILABLE_DESCRIPTION =
  'A pré-visualização da câmera não está disponível neste dispositivo ou ambiente.';

/**
 * Live camera preview with the permission flow built in, optional barcode
 * scanning, and an imperative `ref` ({@link CameraPreviewHandle}) to take a
 * picture with the configured `flash`.
 */
export function CameraPreview({
  active = true,
  facing = 'back',
  enableBarcodeScanner = false,
  barcodeTypes,
  onBarcodeScanned,
  overlay,
  enableTorch = false,
  flash = 'off',
  fallback,
  unavailableTitle = DEFAULT_UNAVAILABLE_TITLE,
  unavailableDescription = DEFAULT_UNAVAILABLE_DESCRIPTION,
  style,
  ref,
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
  const { setCameraRef, handleCameraReady, handleMountError } = useCameraCapture({
    ref,
    canRender: isAvailable && CameraView !== null,
    permissionStatus,
    isCameraActive,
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
        ref={setCameraRef}
        testID="camera-preview-view"
        style={styles.camera}
        facing={facing}
        enableTorch={enableTorch}
        flash={flash}
        onCameraReady={handleCameraReady}
        onMountError={handleMountError}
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
