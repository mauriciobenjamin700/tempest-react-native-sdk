import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { TempestLocale } from '../../services/i18n/tempestLocale';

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
 * Props for {@link PermissionPage}, mirroring `tempest-react-sdk#925`;
 * `locale` is a native addition.
 */
export interface PermissionPageProps {
  /** Which system permission to check and request. */
  permission: PermissionKind;
  /** Content rendered once the permission is granted. */
  children?: ReactNode;
  /** Callback fired when permission is granted. */
  onGranted?: () => void;
  /** Custom heading override. Default: `tempest.permission.<permission>.title`. */
  title?: string;
  /** Custom rationale override. Default: `tempest.permission.<permission>.rationale` (`.denied` once the system stops asking). */
  rationale?: string;
  /** Optional icon or illustration rendered above the heading. */
  icon?: ReactNode;
  /** Label for the request button. Default: `tempest.permission.allow` ("Permitir"). */
  allowLabel?: string;
  /** Label for the settings shortcut when permanently denied. Default: `tempest.permission.settings` ("Abrir ajustes"). */
  settingsLabel?: string;
  /** Heading shown when checking or requesting the permission fails. Default: `tempest.permission.errorTitle`. */
  errorTitle?: string;
  /** Description shown when checking or requesting the permission fails. Default: `tempest.permission.errorDescription`. */
  errorDescription?: string;
  /** Label for the retry action in the error state. Default: `tempest.permission.retry` ("Tentar de novo"). */
  retryLabel?: string;
  /** Language of the built-in texts. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Style applied to the outer `ScreenLayout`. */
  style?: StyleProp<ViewStyle>;
}
