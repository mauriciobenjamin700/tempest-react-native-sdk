import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { TempestLocale } from '../../services/i18n/tempestLocale';

/**
 * Props for {@link NotFoundPage}, ready for Expo Router's `+not-found.tsx`.
 *
 * Mirrors `tempest-react-sdk#923` with native navigation via `expo-router`;
 * `locale` is a native addition.
 */
export interface NotFoundPageProps {
  /** Heading text. Default: `tempest.notFound.title` ("Página não encontrada"). */
  title?: string;
  /** Supporting message. Default: `tempest.notFound.description`. */
  description?: string;
  /** Optional icon or illustration rendered above the heading. */
  icon?: ReactNode;
  /** Route passed to `router.replace` when pressing the home button. Defaults to `"/"`. */
  homeHref?: string;
  /** Label for the primary home action. Default: `tempest.notFound.home` ("Voltar ao início"). */
  homeLabel?: string;
  /** Label for the secondary back action. Default: `tempest.notFound.back` ("Voltar"). */
  backLabel?: string;
  /** Show the requested pathname below the description for support. */
  showPath?: boolean;
  /** Explicit pathname override; when omitted, reads `usePathname()` from `expo-router`. */
  path?: string;
  /** Custom handler for the home button. Defaults to `router.replace(homeHref)`. */
  onGoHome?: () => void;
  /** Custom handler for the back button. Defaults to `router.back()`. */
  onGoBack?: () => void;
  /** Whether to show the back button when history is available. Defaults to `true`. */
  showBack?: boolean;
  /** Language of the built-in texts. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Style applied to the outer `ScreenLayout`. */
  style?: StyleProp<ViewStyle>;
}
