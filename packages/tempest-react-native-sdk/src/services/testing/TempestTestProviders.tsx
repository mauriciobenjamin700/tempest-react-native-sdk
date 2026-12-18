import { type ComponentType, type PropsWithChildren, useMemo } from 'react';
import type { Metrics } from 'react-native-safe-area-context';

import { TempestProvider, type TempestProviderProps } from '../../core/providers/TempestProvider';
import { createMockCameraAdapter } from '../camera/mockCameraAdapter';
import { createMemoryStorage } from '../../storage/memoryStorage';

/**
 * Safe-area metrics of a 390×844 window without insets, the default the
 * wrapper hands `SafeAreaProvider` so it renders under Jest.
 */
export const TEST_SAFE_AREA_METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, right: 0, bottom: 0, left: 0 },
};

/** Provider props a test can override; `children` comes from the test. */
export type TempestTestProvidersOptions = Omit<TempestProviderProps, 'children'>;

/**
 * Build a wrapper component that mounts `TempestProvider` with test-friendly
 * defaults: an in-memory storage (no AsyncStorage), a mock camera adapter
 * (no `expo-image-picker`) and fixed safe-area metrics
 * ({@link TEST_SAFE_AREA_METRICS}), without which `SafeAreaProvider` renders
 * nothing under Jest. Pass it as RNTL's `wrapper` option, or use
 * {@link renderWithTempestProviders} which does it for you.
 *
 * Each wrapper keeps one storage instance, so state written during a test
 * survives re-renders but not other tests.
 *
 * @param options Overrides for `TempestProvider` (theme preference, overrides,
 *   profile, storage, camera).
 * @returns A component that renders its children inside the providers.
 *
 * @example
 * await render(<Screen />, { wrapper: createTempestWrapper({ initialThemePreference: 'dark' }) });
 */
export function createTempestWrapper(
  options: TempestTestProvidersOptions = {}
): ComponentType<PropsWithChildren> {
  return function TempestTestWrapper({ children }: PropsWithChildren) {
    const storage = useMemo(() => options.storage ?? createMemoryStorage(), []);
    const camera = useMemo(() => options.camera ?? createMockCameraAdapter(), []);
    return (
      <TempestProvider
        safeAreaInitialMetrics={TEST_SAFE_AREA_METRICS}
        {...options}
        storage={storage}
        camera={camera}>
        {children}
      </TempestProvider>
    );
  };
}
