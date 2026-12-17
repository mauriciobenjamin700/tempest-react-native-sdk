import { createContext, type ReactNode, useContext, useEffect } from 'react';

import type { TelemetryAdapter } from './types';

const TelemetryContext = createContext<TelemetryAdapter | null>(null);

/** Props of {@link TelemetryProvider}. */
export interface TelemetryProviderProps {
  adapter: TelemetryAdapter;
  children: ReactNode;
}

/**
 * Inject a telemetry adapter into the tree. Apps can swap implementations
 * (Sentry, PostHog, console, the Tempest error route) without touching call
 * sites. `init` runs on mount and `flush` on unmount or adapter change.
 */
export function TelemetryProvider({ adapter, children }: TelemetryProviderProps) {
  useEffect(() => {
    void adapter.init?.();
    return () => {
      void adapter.flush?.();
    };
  }, [adapter]);
  return <TelemetryContext.Provider value={adapter}>{children}</TelemetryContext.Provider>;
}

/**
 * Access the active telemetry adapter. Returns `null` when no provider is
 * mounted, so calls guarded with `?.` are silently dropped (useful in tests).
 */
export function useTelemetry(): TelemetryAdapter | null {
  return useContext(TelemetryContext);
}
