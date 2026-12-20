import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

/**
 * Props for {@link ErrorPage}, designed to plug straight into
 * `<ErrorBoundary fallback={ErrorPage} />`.
 *
 * Mirrors `tempest-react-sdk#924`.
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
  /** Label for the retry action. Defaults to `"Tentar de novo"`. */
  retryLabel?: string;
  /** Label for the home action. Defaults to `"Voltar ao início"`. */
  homeLabel?: string;
  /** Heading override. Defaults to a status-aware PT-BR message. */
  title?: string;
  /** Supporting message override. Defaults to a status-aware PT-BR message. */
  description?: string;
  /** Optional icon or illustration rendered above the heading. */
  icon?: ReactNode;
  /** Optional HTTP status code (e.g. 500, 503). Inferred from `error.status` when present. */
  status?: number;
  /** When `true`, shows error message and stack trace with a copy button. Defaults to `false`. */
  showDetails?: boolean;
  /** Label for the copy button in the details block. Defaults to `"Copiar detalhes"`. */
  copyLabel?: string;
  /** Feedback label after copying details. Defaults to `"Copiado!"`. */
  copiedLabel?: string;
  /** Style applied to the outer `ScreenLayout`. */
  style?: StyleProp<ViewStyle>;
}
