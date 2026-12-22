import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { TempestLocale } from '../../services/i18n/tempestLocale';

/**
 * Props for {@link ErrorPage}, designed to plug straight into
 * `<ErrorBoundary fallback={ErrorPage} />`.
 *
 * Mirrors `tempest-react-sdk#924`; `locale` is a native addition.
 */
export interface ErrorPageProps {
  /** Captured error instance, usually supplied by `ErrorBoundary`. */
  error?: Error | null;
  /** Reset callback supplied by `ErrorBoundary`. */
  reset?: () => void;
  /** Explicit retry handler; takes precedence over `reset`. */
  onRetry?: () => void;
  /** Optional handler to return to the app home screen. */
  onGoHome?: () => void;
  /** Label for the retry action. Default: `tempest.errorPage.retry` ("Tentar de novo"). */
  retryLabel?: string;
  /** Label for the home action. Default: `tempest.errorPage.home` ("Voltar ao início"). */
  homeLabel?: string;
  /** Heading override. Default: status-aware, `tempest.errorPage.title` / `serverTitle` (5xx) / `unavailableTitle` (503). */
  title?: string;
  /** Supporting message override. Default: status-aware, `tempest.errorPage.description` / `serverDescription` / `unavailableDescription`. */
  description?: string;
  /** Optional icon or illustration rendered above the heading. */
  icon?: ReactNode;
  /** Optional HTTP status code (e.g. 500, 503). Inferred from `error.status` when present. */
  status?: number;
  /** When `true`, shows error message and stack trace with a copy button. Defaults to `false`. */
  showDetails?: boolean;
  /** Label for the copy button in the details block. Default: `tempest.errorPage.copy` ("Copiar detalhes"). */
  copyLabel?: string;
  /** Feedback label after copying details. Default: `tempest.errorPage.copied` ("Copiado!"). */
  copiedLabel?: string;
  /** Language of the built-in texts. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Style applied to the outer `ScreenLayout`. */
  style?: StyleProp<ViewStyle>;
}
