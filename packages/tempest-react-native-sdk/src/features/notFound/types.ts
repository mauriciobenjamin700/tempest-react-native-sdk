import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

/**
 * Props for {@link NotFoundPage}, ready for Expo Router's `+not-found.tsx`.
 *
 * Mirrors `tempest-react-sdk#923` with native navigation via `expo-router`.
 */
export interface NotFoundPageProps {
  /** Heading text. Defaults to `"Página não encontrada"`. */
  title?: string;
  /** Supporting message. Defaults to a PT-BR explanation. */
  description?: string;
  /** Optional icon or illustration rendered above the heading. */
  icon?: ReactNode;
  /** Route passed to `router.replace` when pressing the home button. Defaults to `"/"`. */
  homeHref?: string;
  /** Label for the primary home action. Defaults to `"Voltar ao início"`. */
  homeLabel?: string;
  /** Label for the secondary back action. Defaults to `"Voltar"`. */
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
  /** Style applied to the outer `ScreenLayout`. */
  style?: StyleProp<ViewStyle>;
}
