import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

/** System permissions supported by {@link PermissionPage} and {@link usePermissionStatus}. */
export type PermissionKind = 'camera' | 'microphone' | 'location' | 'notifications';

/** Normalized permission status across Expo modules. */
export type PermissionStatus = 'undetermined' | 'granted' | 'denied';

/** Full state returned by {@link usePermissionStatus}. */
export interface PermissionState {
  status: PermissionStatus;
  canAskAgain: boolean;
  granted: boolean;
  isLoading: boolean;
  error: Error | null;
  refresh: () => Promise<PermissionStatus>;
  request: () => Promise<PermissionStatus>;
}

/**
 * Props for {@link PermissionPage}, mirroring `tempest-react-sdk#925`.
 */
export interface PermissionPageProps {
  /** Which system permission to check and request. */
  permission: PermissionKind;
  /** Content rendered once the permission is granted. */
  children?: ReactNode;
  /** Callback fired when permission is granted. */
  onGranted?: () => void;
  /** Custom heading override. Defaults to a PT-BR title for the permission. */
  title?: string;
  /** Custom rationale override explaining why the app needs access. */
  rationale?: string;
  /** Optional icon or illustration rendered above the heading. */
  icon?: ReactNode;
  /** Label for the request button. Defaults to `"Permitir"`. */
  allowLabel?: string;
  /** Label for the settings shortcut when permanently denied. Defaults to `"Abrir ajustes"`. */
  settingsLabel?: string;
  /** Heading shown when checking or requesting the permission fails. */
  errorTitle?: string;
  /** User-friendly description shown when checking or requesting the permission fails. */
  errorDescription?: string;
  /** Label for the retry action in the error state. Defaults to `"Tentar de novo"`. */
  retryLabel?: string;
  /** Style applied to the outer `ScreenLayout`. */
  style?: StyleProp<ViewStyle>;
}
