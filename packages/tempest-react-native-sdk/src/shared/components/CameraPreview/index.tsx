import { View } from 'react-native';

import { useStyles } from '../../hooks/useStyles';

import { CameraPreviewGate } from './CameraPreviewGate';
import { createStyles } from './styles.module';
import type { CameraPreviewLabels, CameraPreviewProps } from './types';
import { useCameraCapture } from './useCameraCapture';
import { useLightMeter } from './useLightMeter';
import {
  type CameraBarcodeBounds,
  type CameraBarcodePoint,
  type CameraBarcodeResult,
  useCameraLifecycle,
} from './useCameraLifecycle';

export type { CameraBarcodeBounds, CameraBarcodePoint, CameraBarcodeResult, CameraPreviewLabels, CameraPreviewProps };
export {
  CameraCaptureError,
  type CameraCaptureErrorCode,
  type CameraFlashMode,
  type CameraLightMeterOptions,
  type CameraPicture,
  type CameraPreviewHandle,
  type CameraTakePictureOptions,
} from './cameraCapture';
export {
  DEFAULT_LOW_LIGHT_LUX,
  estimateSceneLight,
  type CameraLightReading,
  type CameraLightSource,
  type EstimateSceneLightOptions,
} from './lightMeter';

/**
 * Live camera preview with the permission flow built in, optional barcode
 * scanning, an imperative `ref` ({@link CameraPreviewHandle}) to take a
 * picture with the configured `flash`, and an optional periodic light meter
 * (`onLightLevel`). Needs the `expo-camera` peer and a development build.
 *
 * @example
 * <CameraPreview enableBarcodeScanner onBarcodeScanned={(r) => setCode(r.data)} style={{ height: 320 }} />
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
  unavailableTitle,
  unavailableDescription,
  labels,
  locale,
  permissionPrompt,
  style,
  onLightLevel,
  lightMeter,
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
    permissionPrompt,
  });
  const { setCameraRef, isReady, measureLight, handleCameraReady, handleMountError } =
    useCameraCapture({
      ref,
      canRender: isAvailable && CameraView !== null,
      permissionStatus,
      isCameraActive,
      flash,
      enableTorch,
      lightMeter,
    });
  useLightMeter({
    enabled: Boolean(onLightLevel) && isCameraActive && isReady && flash === 'off' && !enableTorch,
    intervalMs: lightMeter?.intervalMs,
    measure: measureLight,
    onReading: onLightLevel,
    onError: lightMeter?.onError,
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
          labels={labels}
          locale={locale}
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
        animateShutter={!onLightLevel}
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
