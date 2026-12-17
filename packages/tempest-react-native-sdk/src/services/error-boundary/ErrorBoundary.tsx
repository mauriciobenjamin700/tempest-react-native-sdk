import { Component, type ErrorInfo, type ReactNode } from 'react';

/** What a render-prop `fallback` receives. */
export interface ErrorBoundaryRenderProps {
  /** The error a descendant threw. */
  error: Error;
  /** Clears the boundary so its children render again. */
  reset: () => void;
}

/**
 * Props for {@link ErrorBoundary}. Same API as the web SDK.
 */
export interface ErrorBoundaryProps {
  children: ReactNode;
  /**
   * Element shown when a descendant throws. Receives the captured error and a
   * `reset` callback that clears the boundary state.
   */
  fallback: ReactNode | ((props: ErrorBoundaryRenderProps) => ReactNode);
  /** Forwarded to your error tracker (Sentry, Datadog, console, etc.). */
  onError?: (error: Error, info: ErrorInfo) => void;
  /**
   * When any value in this array changes, the boundary automatically resets.
   * Useful for clearing the error after a navigation (pass the route path).
   */
  resetKeys?: readonly unknown[];
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * Whether two `resetKeys` arrays differ by length or by any `Object.is` slot.
 */
function keysChanged(a: readonly unknown[] = [], b: readonly unknown[] = []): boolean {
  if (a.length !== b.length) return true;
  return a.some((value, index) => !Object.is(value, b[index]));
}

/**
 * Class-based React error boundary with a render-prop or static fallback.
 * Auto-resets when any value in `resetKeys` changes.
 *
 * Works the same on Android, iOS and web: React error boundaries are a React
 * feature, not a DOM one. Like on the web, only errors thrown during render,
 * in lifecycle methods and in constructors are caught; errors in event
 * handlers and async code must be re-thrown in a render with
 * {@link useErrorHandler}. In development React Native still shows the red
 * box (LogBox) for a caught error before the fallback appears; release builds
 * show only the fallback.
 *
 * @example
 * <ErrorBoundary
 *   resetKeys={[pathname]}
 *   onError={(err) => reportError(err)}
 *   fallback={({ error, reset }) => (
 *     <ErrorState description={error.message} onRetry={reset} />
 *   )}>
 *   <App />
 * </ErrorBoundary>
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    this.props.onError?.(error, info);
  }

  override componentDidUpdate(previousProps: ErrorBoundaryProps): void {
    if (this.state.error && keysChanged(previousProps.resetKeys, this.props.resetKeys)) {
      this.reset();
    }
  }

  reset = (): void => {
    this.setState({ error: null });
  };

  override render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;
    const { fallback } = this.props;
    if (typeof fallback === 'function') {
      return fallback({ error, reset: this.reset });
    }
    return fallback;
  }
}
