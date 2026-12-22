import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { TempestLocale } from '../../services/i18n/tempestLocale';

/** Platform-specific store URLs for {@link ForceUpdatePage}. */
export interface StoreUrls {
  ios?: string;
  android?: string;
  /** Optional HTTPS fallback when a `market://` URL cannot be opened. */
  androidFallback?: string;
}

/**
 * Props for {@link ForceUpdatePage}, mirroring `tempest-react-sdk#926`.
 */
export interface ForceUpdatePageProps {
  /** Custom heading override. Defaults to `"Atualização necessária"`. */
  title?: string;
  /** Custom description override. */
  description?: string;
  /** Optional icon or illustration rendered above the heading. */
  icon?: ReactNode;
  /** Store URLs per platform, opened by default when tapping Update. */
  storeUrl?: StoreUrls;
  /** Minimum required version displayed for reference. */
  minimumVersion?: string;
  /** Installed version override; defaults to `expo-application` when installed. */
  currentVersion?: string;
  /** Primary button label. Defaults to `"Atualizar"`. */
  updateLabel?: string;
  /** Dismiss button label when `dismissible` is `true`. Defaults to `"Agora não"`. */
  dismissLabel?: string;
  /** When `true`, allows dismissing and stops intercepting Android Back. Defaults to `false`. */
  dismissible?: boolean;
  /** Called when the user dismisses a dismissible update prompt. */
  onDismiss?: () => void;
  /** Custom update handler overriding OTA reload and store links. */
  onUpdate?: () => void | Promise<void>;
  /** When `true`, attempts `expo-updates` `reloadAsync()` before falling back to the store URL. */
  preferOta?: boolean;
  /** Called if opening the store URL or running `onUpdate` rejects. */
  onError?: (error: unknown) => void;
  /** Style applied to the outer `ScreenLayout`. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Props for {@link MaintenancePage}, mirroring `tempest-react-sdk#926`;
 * `locale` is a native addition.
 */
export interface MaintenancePageProps {
  /** Custom heading override. Default: `tempest.maintenance.title` ("Em manutenção"). */
  title?: string;
  /** Custom description override. Default: `tempest.maintenance.description`. */
  description?: string;
  /** Optional icon or illustration rendered above the heading. */
  icon?: ReactNode;
  /** Expected return timestamp, formatted with `Intl` in the resolved locale (`tempest.maintenance.until`). */
  until?: Date | string;
  /** Retry callback rendered as the retry button. */
  onRetry?: () => void;
  /** Label for the retry button. Default: `tempest.maintenance.retry` ("Tentar de novo"). */
  retryLabel?: string;
  /** Optional external status page URL. */
  statusUrl?: string;
  /** Label for the status page button. Default: `tempest.maintenance.status` ("Ver status do serviço"). */
  statusLabel?: string;
  /** Called if opening `statusUrl` rejects. */
  onError?: (error: unknown) => void;
  /** Language of the built-in texts and of the `until` date. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Style applied to the outer `ScreenLayout`. */
  style?: StyleProp<ViewStyle>;
}
