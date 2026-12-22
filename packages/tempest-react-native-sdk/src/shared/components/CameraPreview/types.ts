import type { ReactNode, Ref } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type {
  CameraFlashMode,
  CameraLightMeterOptions,
  CameraPreviewHandle,
} from './cameraCapture';
import type { CameraLightReading } from './lightMeter';
import type { CameraBarcodeResult } from './useCameraLifecycle';

export type CameraPreviewProps = {
  active?: boolean;
  facing?: 'back' | 'front';
  enableBarcodeScanner?: boolean;
  barcodeTypes?: string[];
  onBarcodeScanned?: (result: CameraBarcodeResult) => void;
  overlay?: ReactNode;
  /** Turns the torch on while the preview is live. */
  enableTorch?: boolean;
  /**
   * Flash fired by `takePicture` (`'off'` by default). Applied at capture
   * time only; the continuous lamp is `enableTorch`.
   */
  flash?: CameraFlashMode;
  /** Rendered instead of the "camera unavailable" state, e.g. a manual-entry field. */
  fallback?: ReactNode;
  unavailableTitle?: string;
  unavailableDescription?: string;
  style?: StyleProp<ViewStyle>;
  /**
   * Turns the periodic light meter on: a silent metering capture every
   * `lightMeter.intervalMs` while the preview is live, `flash` is `'off'` and
   * the torch is off. Also disables the shutter animation, which would
   * otherwise blink on every reading.
   */
  onLightLevel?: (reading: CameraLightReading) => void;
  /** Light meter tuning; also applies to `ref.measureLight()`. */
  lightMeter?: CameraLightMeterOptions;
  /** Receives {@link CameraPreviewHandle} (`takePicture`, `measureLight`, `isReady`). */
  ref?: Ref<CameraPreviewHandle>;
};
