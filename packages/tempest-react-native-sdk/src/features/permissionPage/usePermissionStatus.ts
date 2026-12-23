import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { loadPermissionDriver, normalizePermissionResponse } from '../../services/permissions/runtime';
import type { PermissionKind, PermissionState, PermissionStatus } from './types';

/**
 * Tracks and requests a system permission (`camera`, `microphone`, `location`,
 * `notifications` or `mediaLibrary`), re-checking whenever the app returns to the foreground.
 *
 * The underlying Expo module is loaded lazily so apps only need the peer for
 * the permission they actually use.
 *
 * @param permission Permission identifier.
 * @returns Current permission status, `canAskAgain`, `refresh` and `request`.
 */
export function usePermissionStatus(permission: PermissionKind): PermissionState {
  const [status, setStatus] = useState<PermissionStatus>('undetermined');
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const applyResult = useCallback((next: { status: PermissionStatus; canAskAgain: boolean }) => {
    setStatus(next.status);
    setCanAskAgain(next.canAskAgain);
    setError(null);
    return next.status;
  }, []);

  const refresh = useCallback(async (showSpinner = false): Promise<PermissionStatus> => {
    if (showSpinner) setIsLoading(true);
    try {
      const driver = loadPermissionDriver(permission);
      const raw = await driver.get();
      return applyResult(normalizePermissionResponse(raw));
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
      return 'undetermined';
    } finally {
      setIsLoading(false);
    }
  }, [permission, applyResult]);

  const request = useCallback(async (): Promise<PermissionStatus> => {
    setIsLoading(true);
    try {
      const driver = loadPermissionDriver(permission);
      const raw = await driver.request();
      return applyResult(normalizePermissionResponse(raw));
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
      return 'denied';
    } finally {
      setIsLoading(false);
    }
  }, [permission, applyResult]);

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        const driver = loadPermissionDriver(permission);
        const raw = await driver.get();
        if (!cancelled) applyResult(normalizePermissionResponse(raw));
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    void check();
    return () => {
      cancelled = true;
    };
  }, [permission, applyResult]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void refresh(false);
      }
    });
    return () => subscription.remove();
  }, [refresh]);

  return {
    status,
    canAskAgain,
    granted: status === 'granted',
    isLoading,
    error,
    refresh,
    request,
  };
}
