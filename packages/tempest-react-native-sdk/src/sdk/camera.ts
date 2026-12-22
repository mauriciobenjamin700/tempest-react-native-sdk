/**
 * `tempest-react-native-sdk/camera` entry.
 */
export {
  createExpoImagePickerAdapter,
  mapExpoPermissionStatus,
} from '../services/camera/expoImagePickerAdapter';
export { createMockCameraAdapter } from '../services/camera/mockCameraAdapter';
export {
  type CameraAdapter,
  type CameraCaptureOptions,
  type CameraPermissionStatus,
  type CapturedMedia,
  type MockCameraAdapterConfig,
} from '../services/camera/types';

export {
  CameraCaptureError,
  CameraPreview,
  type CameraBarcodeResult,
  type CameraCaptureErrorCode,
  type CameraFlashMode,
  type CameraPicture,
  type CameraPreviewHandle,
  type CameraPreviewProps,
  type CameraTakePictureOptions,
} from '../shared/components/CameraPreview';

export {
  type CameraBarcodeBounds,
  type CameraBarcodePoint,
} from '../shared/components/CameraPreview';

export {
  BarcodeScanner,
  type BarcodeScannerProps,
} from '../shared/components/BarcodeScanner';

export {
  useMediaPermission,
  type MediaPermissionName,
  type MediaPermissionState,
  type UseMediaPermissionResult,
} from '../shared/hooks/useMediaPermission';
