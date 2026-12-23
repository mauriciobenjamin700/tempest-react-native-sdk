import type { ReactNode, Ref } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { PermissionPromptSetting } from '../../../services/permissions/promptTypes';
import type { TempestLocale } from '../../../services/i18n/tempestLocale';

import type {
  CameraFlashMode,
  CameraLightMeterOptions,
  CameraPreviewHandle,
} from './cameraCapture';
import type { CameraLightReading } from './lightMeter';
import type { CameraBarcodeResult } from './useCameraLifecycle';

/** Texts of the permission and status states of {@link CameraPreviewProps}; each defaults to its `tempest.cameraPreview.*` key. */
export type CameraPreviewLabels = {
  blockedTitle: string;
  blockedDescription: string;
  openSettings: string;
  permissionTitle: string;
  permissionDescription: string;
  allow: string;
  checking: string;
  paused: string;
};

/**
 * Props of `CameraPreview`. Native-only component (the web SDK has no camera
 * preview); it needs the optional peer `expo-camera`, and without it renders
 * the "camera unavailable" state (or `fallback`).
 */
export type CameraPreviewProps = {
  /**
   * Keep the camera running. `false` pauses it (the paused state is shown);
   * it also pauses on its own while the app is in the background or inactive.
   * Default `true`.
   */
  active?: boolean;
  /** Which camera to open. Default `'back'`. */
  facing?: 'back' | 'front';
  /** Read barcodes and report them to `onBarcodeScanned`. Default `false`. */
  enableBarcodeScanner?: boolean;
  /** `expo-camera` barcode types to read. Default `['qr']` (also when empty). */
  barcodeTypes?: string[];
  /**
   * Called with each barcode read while the preview is live, at most once
   * every 800 ms. Needs `enableBarcodeScanner`.
   */
  onBarcodeScanned?: (result: CameraBarcodeResult) => void;
  /** Node drawn over the live preview (a scan frame, hints); touches pass through to the camera where it has no content. */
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
  /** Default: `tempest.cameraPreview.unavailableTitle` ("Câmera indisponível"). */
  unavailableTitle?: string;
  /** Default: `tempest.cameraPreview.unavailableDescription`. */
  unavailableDescription?: string;
  /** Overrides for the permission and status texts; they win over the catalog. */
  labels?: Partial<CameraPreviewLabels>;
  /** Language of the built-in texts. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /**
   * Open the styled pre-permission prompt when the gate's "Permitir" is
   * pressed, instead of the system dialog directly (`true` or prompt
   * options; needs a `ModalsProvider`). "Agora não" keeps the gate as is.
   */
  permissionPrompt?: PermissionPromptSetting;
  /** Style of the container; give it a size, the preview fills it. */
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
