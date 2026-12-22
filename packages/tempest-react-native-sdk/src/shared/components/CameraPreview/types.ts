import type { ReactNode, Ref } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { CameraFlashMode, CameraPreviewHandle } from './cameraCapture';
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
  /** Receives {@link CameraPreviewHandle} (`takePicture`, `isReady`). */
  ref?: Ref<CameraPreviewHandle>;
};
